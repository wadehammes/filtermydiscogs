import crypto from "node:crypto";
import OAuth from "oauth-1.0a";
import { parseRetryAfterMs } from "src/api/apiFetchError";
import {
  type DiscogsApiError,
  isDiscogsInvalidTokenStatus,
} from "src/lib/discogs-api-error";
import { discogsFetch } from "src/lib/discogs-fetch";
import { recordDiscogsRateLimitHeaders } from "src/lib/discogs-rate-limit";
import { runThrottledDiscogsRequest } from "src/lib/discogs-request-throttle";
import type {
  DiscogsCollection,
  DiscogsCollectionFieldsResponse,
  DiscogsSearchResponse,
} from "src/types";

const discogsApiUserAgent = (): string =>
  process.env.DISCOGS_API_USER_AGENT?.trim() ||
  "FilterMyDisco.gs/1.0 +https://www.filtermydisco.gs";

const MAX_PLAIN_TEXT_ERROR_MESSAGE_LENGTH = 200;

const OAUTH_NONCE_CHARSET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const isShortPlainTextErrorBody = (text: string): boolean =>
  text.length > 0 &&
  text.length <= MAX_PLAIN_TEXT_ERROR_MESSAGE_LENGTH &&
  !text.startsWith("<");

interface OAuthHeaders {
  Authorization: string;
}

interface FetchOptions {
  method: string;
  headers: Record<string, string>;
  body?: string;
}

interface DiscogsIdentity {
  id: number;
  username: string;
  resource_url: string;
  consumer_name: string;
  [key: string]: unknown;
}

interface DiscogsUserProfile {
  id: number;
  username: string;
  avatar_url?: string | null;
  email?: string;
  [key: string]: unknown;
}

interface DiscogsTokens {
  oauth_token: string;
  oauth_token_secret: string;
}

interface DiscogsAccessTokens {
  oauth_token: string;
  oauth_token_secret: string;
}

type AuthenticatedRequestData = Record<string, string | number>;

class DiscogsOAuthService {
  private oauth: OAuth;
  private consumerKey: string;
  private consumerSecret: string;
  private callbackUrl: string;
  private inFlightGetRequests = new Map<string, Promise<unknown>>();

  constructor() {
    this.consumerKey = process.env.DISCOGS_CONSUMER_KEY?.trim() ?? "";
    this.consumerSecret = process.env.DISCOGS_CONSUMER_SECRET?.trim() ?? "";
    this.callbackUrl =
      process.env.DISCOGS_CALLBACK_URL ||
      "http://localhost:6767/api/auth/callback";

    if (!(this.consumerKey && this.consumerSecret)) {
      throw new Error("Discogs OAuth credentials not configured");
    }

    this.oauth = new OAuth({
      consumer: {
        key: this.consumerKey,
        secret: this.consumerSecret,
      },
      signature_method: "HMAC-SHA1",
      hash_function(baseString, key) {
        return crypto
          .createHmac("sha1", key)
          .update(baseString)
          .digest("base64");
      },
    });

    this.oauth.getNonce = () => {
      const charsetLen = OAUTH_NONCE_CHARSET.length;
      let result = "";

      for (let i = 0; i < this.oauth.nonce_length; i += 1) {
        const index = crypto.randomInt(0, charsetLen);
        result += OAUTH_NONCE_CHARSET[index];
      }

      return result;
    };
  }

  private getOAuthHeaders(
    url: string,
    method: string,
    oauthToken: string,
    oauthTokenSecret: string,
    _additionalData: AuthenticatedRequestData = {},
  ): OAuthHeaders {
    const requestData = {
      url,
      method,
    };

    const hasAccessToken = oauthToken.length > 0 && oauthTokenSecret.length > 0;
    const oauthData = hasAccessToken
      ? this.oauth.authorize(requestData, {
          key: oauthToken,
          secret: oauthTokenSecret,
        })
      : this.oauth.authorize(requestData);

    const oauthHeaders = this.oauth.toHeader(oauthData);

    return oauthHeaders as OAuthHeaders;
  }

  async makeConsumerRequest(
    url: string,
    method: string = "GET",
    options: { skipThrottle?: boolean } = {},
  ): Promise<unknown> {
    const requestUrl = url;
    const inFlightKey =
      method === "GET" && !options.skipThrottle
        ? `${requestUrl}:consumer`
        : null;

    if (inFlightKey) {
      const inFlight = this.inFlightGetRequests.get(inFlightKey);
      if (inFlight !== undefined) {
        return inFlight;
      }
    }

    const request = this.executeConsumerRequest({
      requestUrl,
      method,
      options,
    });

    if (inFlightKey) {
      this.inFlightGetRequests.set(inFlightKey, request);
      void request
        .finally(() => {
          this.inFlightGetRequests.delete(inFlightKey);
        })
        .catch(() => undefined);
    }

    return request;
  }

  private async executeConsumerRequest({
    requestUrl,
    method,
    options,
  }: {
    requestUrl: string;
    method: string;
    options: { skipThrottle?: boolean };
  }): Promise<unknown> {
    const oauthHeaders = this.oauth.toHeader(
      this.oauth.authorize({
        url: requestUrl,
        method,
      }),
    ) as OAuthHeaders;

    const headers: Record<string, string> = {
      "User-Agent": discogsApiUserAgent(),
      ...oauthHeaders,
    };
    if (method !== "GET") {
      headers["Content-Type"] = "application/json";
    }

    const fetchOptions: FetchOptions = {
      method,
      headers,
    };

    const runFetch = () => discogsFetch(requestUrl, fetchOptions);
    const response = options.skipThrottle
      ? await runFetch()
      : await runThrottledDiscogsRequest(runFetch);
    recordDiscogsRateLimitHeaders(response.headers);

    if (!response.ok) {
      const bodyText = await response.text();
      const bodyPreview = bodyText.slice(0, 2000);
      if (!isDiscogsInvalidTokenStatus(response.status)) {
        console.error("Discogs API non-OK response:", {
          body: bodyPreview,
          status: response.status,
          url: requestUrl,
        });
      }
      let errorMessage = `Discogs API error: ${response.status}`;
      try {
        const errorData = JSON.parse(bodyText) as {
          error?: unknown;
          message?: unknown;
        };
        if (typeof errorData.message === "string") {
          errorMessage = errorData.message;
        } else if (typeof errorData.error === "string") {
          errorMessage = errorData.error;
        }
      } catch {
        const plainText = bodyText.trim();
        if (isShortPlainTextErrorBody(plainText)) {
          errorMessage = plainText;
        }
      }
      const error = new Error(errorMessage) as DiscogsApiError;
      error.status = response.status;
      const retryAfterMs = parseRetryAfterMs(response);
      if (retryAfterMs !== undefined) {
        error.retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
      }
      throw error;
    }

    const contentType = response.headers.get("content-type");
    if (contentType?.includes("application/json")) {
      return response.json();
    }

    return response.text();
  }

  async makeAuthenticatedRequest(
    url: string,
    oauthToken: string,
    oauthTokenSecret: string,
    method: string = "GET",
    additionalData: AuthenticatedRequestData = {},
    options: { skipThrottle?: boolean } = {},
  ): Promise<unknown> {
    let requestUrl = url;
    if (method === "GET" && Object.keys(additionalData).length > 0) {
      const urlObj = new URL(url);
      Object.entries(additionalData).forEach(([key, value]) => {
        urlObj.searchParams.append(key, String(value));
      });
      requestUrl = urlObj.toString();
    }

    const inFlightKey =
      method === "GET" && !options.skipThrottle
        ? `${requestUrl}:${oauthToken || "consumer"}`
        : null;

    if (inFlightKey) {
      const inFlight = this.inFlightGetRequests.get(inFlightKey);
      if (inFlight !== undefined) {
        return inFlight;
      }
    }

    const request = this.executeAuthenticatedRequest({
      requestUrl,
      method,
      oauthToken,
      oauthTokenSecret,
      additionalData,
      options,
    });

    if (inFlightKey) {
      this.inFlightGetRequests.set(inFlightKey, request);
      void request
        .finally(() => {
          this.inFlightGetRequests.delete(inFlightKey);
        })
        .catch(() => undefined);
    }

    return request;
  }

  private async executeAuthenticatedRequest({
    requestUrl,
    method,
    oauthToken,
    oauthTokenSecret,
    additionalData,
    options,
  }: {
    requestUrl: string;
    method: string;
    oauthToken: string;
    oauthTokenSecret: string;
    additionalData: AuthenticatedRequestData;
    options: { skipThrottle?: boolean };
  }): Promise<unknown> {
    const oauthHeaders = this.getOAuthHeaders(
      requestUrl,
      method,
      oauthToken,
      oauthTokenSecret,
      additionalData,
    );

    const headers: Record<string, string> = {
      "User-Agent": discogsApiUserAgent(),
      ...oauthHeaders,
    };
    if (method !== "GET") {
      headers["Content-Type"] = "application/json";
    }

    const fetchOptions: FetchOptions = {
      method,
      headers,
    };

    if (
      (method === "POST" || method === "PUT") &&
      Object.keys(additionalData).length > 0
    ) {
      fetchOptions.body = JSON.stringify(additionalData);
    }

    const runFetch = () => discogsFetch(requestUrl, fetchOptions);
    const response = options.skipThrottle
      ? await runFetch()
      : await runThrottledDiscogsRequest(runFetch);
    recordDiscogsRateLimitHeaders(response.headers);

    if (!response.ok) {
      const bodyText = await response.text();
      const bodyPreview = bodyText.slice(0, 2000);
      if (!isDiscogsInvalidTokenStatus(response.status)) {
        console.error("Discogs API non-OK response:", {
          body: bodyPreview,
          status: response.status,
          url: requestUrl,
        });
      }
      let errorMessage = `Discogs API error: ${response.status}`;
      try {
        const errorData = JSON.parse(bodyText) as {
          error?: unknown;
          message?: unknown;
        };
        if (typeof errorData.message === "string") {
          errorMessage = errorData.message;
        } else if (typeof errorData.error === "string") {
          errorMessage = errorData.error;
        }
      } catch {
        const plainText = bodyText.trim();
        if (isShortPlainTextErrorBody(plainText)) {
          errorMessage = plainText;
        }
      }
      const error = new Error(errorMessage) as DiscogsApiError;
      error.status = response.status;
      const retryAfterMs = parseRetryAfterMs(response);
      if (retryAfterMs !== undefined) {
        error.retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
      }
      throw error;
    }

    if (response.status === 204 || response.status === 205) {
      return null;
    }

    const bodyText = await response.text();
    if (!bodyText.trim()) {
      return null;
    }

    return JSON.parse(bodyText) as unknown;
  }

  async getRequestToken(callbackUrl?: string): Promise<DiscogsTokens> {
    const url = "https://api.discogs.com/oauth/request_token";
    const method = "POST";
    const callback = callbackUrl || this.callbackUrl;

    const body = new URLSearchParams({
      oauth_callback: callback,
    });

    const requestData = {
      url,
      method,
      data: { oauth_callback: callback },
    };

    const oauthHeaders = this.oauth.toHeader(this.oauth.authorize(requestData));

    const response = await discogsFetch(url, {
      method,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": discogsApiUserAgent(),
        ...oauthHeaders,
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Request token error response:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      throw new Error(`Failed to get request token: ${response.status}`);
    }

    const responseText = await response.text();
    const params = new URLSearchParams(responseText);

    return {
      oauth_token: params.get("oauth_token") || "",
      oauth_token_secret: params.get("oauth_token_secret") || "",
    };
  }

  getAuthorizationUrl(oauthToken: string): string {
    return `https://www.discogs.com/oauth/authorize?oauth_token=${oauthToken}`;
  }

  async getAccessToken(
    oauthToken: string,
    oauthTokenSecret: string,
    oauthVerifier: string,
  ): Promise<DiscogsAccessTokens> {
    const url = "https://api.discogs.com/oauth/access_token";
    const method = "POST";

    const body = new URLSearchParams({
      oauth_verifier: oauthVerifier,
    });

    const requestData = {
      url,
      method,
      data: { oauth_verifier: oauthVerifier },
    };

    const token = {
      key: oauthToken,
      secret: oauthTokenSecret,
    };

    const oauthHeaders = this.oauth.toHeader(
      this.oauth.authorize(requestData, token),
    );

    const response = await discogsFetch(url, {
      method,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": discogsApiUserAgent(),
        ...oauthHeaders,
      },
      body: body.toString(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Access token error response:", {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      throw new Error(`Failed to get access token: ${response.status}`);
    }

    const responseText = await response.text();
    const params = new URLSearchParams(responseText);

    return {
      oauth_token: params.get("oauth_token") || "",
      oauth_token_secret: params.get("oauth_token_secret") || "",
    };
  }

  async getIdentity(
    oauthToken: string,
    oauthTokenSecret: string,
  ): Promise<DiscogsIdentity> {
    return this.makeAuthenticatedRequest(
      "https://api.discogs.com/oauth/identity",
      oauthToken,
      oauthTokenSecret,
      "GET",
      {},
      { skipThrottle: true },
    ) as Promise<DiscogsIdentity>;
  }

  async getUserProfile(
    username: string,
    oauthToken: string,
    oauthTokenSecret: string,
    options?: { skipThrottle?: boolean },
  ): Promise<DiscogsUserProfile> {
    return this.makeAuthenticatedRequest(
      `https://api.discogs.com/users/${encodeURIComponent(username)}`,
      oauthToken,
      oauthTokenSecret,
      "GET",
      {},
      { skipThrottle: options?.skipThrottle ?? false },
    ) as Promise<DiscogsUserProfile>;
  }

  async getCollection(
    username: string,
    oauthToken: string,
    oauthTokenSecret: string,
    page: number = 1,
    perPage: number = 100,
    sort: string = "added",
    sortOrder: string = "desc",
  ): Promise<DiscogsCollection> {
    const url = `https://api.discogs.com/users/${username}/collection/folders/0/releases`;

    try {
      const result = await this.makeAuthenticatedRequest(
        url,
        oauthToken,
        oauthTokenSecret,
        "GET",
        {
          page: page.toString(),
          per_page: perPage.toString(),
          sort,
          sort_order: sortOrder,
        },
      );

      return result as DiscogsCollection;
    } catch (error) {
      console.error("getCollection error:", error);
      throw error;
    }
  }

  async searchReleases(
    oauthToken: string,
    oauthTokenSecret: string,
    query: string,
    page: number = 1,
    perPage: number = 100,
    type: string = "release",
    format?: string,
    year?: string,
    genre?: string,
    style?: string,
  ): Promise<DiscogsSearchResponse> {
    const url = "https://api.discogs.com/database/search";

    const searchParams: Record<string, string> = {
      q: query,
      type,
      page: page.toString(),
      per_page: perPage.toString(),
    };

    if (format) {
      searchParams.format = format;
    }
    if (year) {
      searchParams.year = year;
    }
    if (genre) {
      searchParams.genre = genre;
    }
    if (style) {
      searchParams.style = style;
    }

    try {
      const result = await this.makeAuthenticatedRequest(
        url,
        oauthToken,
        oauthTokenSecret,
        "GET",
        searchParams,
      );

      return result as DiscogsSearchResponse;
    } catch (error) {
      console.error("searchReleases error:", error);
      throw error;
    }
  }

  private parseCurrencyValue(value: string | number | undefined): number {
    if (typeof value === "number") {
      return value;
    }
    if (!value || typeof value !== "string") {
      return 0;
    }
    const cleaned = value.replace(/[$,\s]/g, "");
    const parsed = Number.parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  async getCollectionFields(
    username: string,
    oauthToken: string,
    oauthTokenSecret: string,
  ): Promise<DiscogsCollectionFieldsResponse> {
    const url = `https://api.discogs.com/users/${username}/collection/fields`;

    const result = await this.makeAuthenticatedRequest(
      url,
      oauthToken,
      oauthTokenSecret,
    );

    return result as DiscogsCollectionFieldsResponse;
  }

  async updateCollectionInstanceField({
    username,
    folderId,
    releaseId,
    instanceId,
    fieldId,
    value,
    oauthToken,
    oauthTokenSecret,
  }: {
    username: string;
    folderId: number;
    releaseId: number;
    instanceId: number;
    fieldId: number;
    value: string;
    oauthToken: string;
    oauthTokenSecret: string;
  }): Promise<void> {
    const url = `https://api.discogs.com/users/${username}/collection/folders/${folderId}/releases/${releaseId}/instances/${instanceId}/fields/${fieldId}`;

    try {
      await this.makeAuthenticatedRequest(
        url,
        oauthToken,
        oauthTokenSecret,
        "POST",
        { value },
      );
    } catch (error) {
      console.error("updateCollectionInstanceField error:", error);
      throw error;
    }
  }

  async updateReleaseRating({
    releaseId,
    username,
    rating,
    oauthToken,
    oauthTokenSecret,
  }: {
    releaseId: number;
    username: string;
    rating: number;
    oauthToken: string;
    oauthTokenSecret: string;
  }): Promise<{ username: string; release_id: number; rating: number }> {
    const url = `https://api.discogs.com/releases/${releaseId}/rating/${username}`;

    try {
      const result = await this.makeAuthenticatedRequest(
        url,
        oauthToken,
        oauthTokenSecret,
        "PUT",
        { rating },
      );

      return result as {
        username: string;
        release_id: number;
        rating: number;
      };
    } catch (error) {
      console.error("updateReleaseRating error:", error);
      throw error;
    }
  }

  async deleteReleaseRating({
    releaseId,
    username,
    oauthToken,
    oauthTokenSecret,
  }: {
    releaseId: number;
    username: string;
    oauthToken: string;
    oauthTokenSecret: string;
  }): Promise<void> {
    const url = `https://api.discogs.com/releases/${releaseId}/rating/${username}`;

    try {
      await this.makeAuthenticatedRequest(
        url,
        oauthToken,
        oauthTokenSecret,
        "DELETE",
      );
    } catch (error) {
      console.error("deleteReleaseRating error:", error);
      throw error;
    }
  }

  async getCollectionValue(
    username: string,
    oauthToken: string,
    oauthTokenSecret: string,
  ): Promise<{ minimum: number; median: number; maximum: number }> {
    const url = `https://api.discogs.com/users/${username}/collection/value`;

    try {
      const result = (await this.makeAuthenticatedRequest(
        url,
        oauthToken,
        oauthTokenSecret,
      )) as {
        minimum?: string | number;
        median?: string | number;
        maximum?: string | number;
      };

      if (!result || typeof result !== "object") {
        throw new Error("Invalid response format from Discogs API");
      }

      const minimum = this.parseCurrencyValue(result.minimum);
      const median = this.parseCurrencyValue(result.median);
      const maximum = this.parseCurrencyValue(result.maximum);

      if (
        Number.isNaN(minimum) ||
        Number.isNaN(median) ||
        Number.isNaN(maximum)
      ) {
        throw new Error(
          "Collection value contains invalid numbers. The collection value endpoint may not be available for this account.",
        );
      }

      return { minimum, median, maximum };
    } catch (error) {
      console.error("getCollectionValue error:", error);
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Failed to fetch collection value from Discogs");
    }
  }
}

export const discogsOAuthService = new DiscogsOAuthService();
