import type { ErrorEvent } from "@sentry/core";
import {
  buildBrowserSentryInitOptions,
  resolveSentryDsn,
  resolveSentryEnabled,
  resolveSentryReplayOnErrorSampleRate,
  resolveSentryReplaySessionSampleRate,
  sentryBeforeSend,
} from "src/lib/sentry/sentryInitOptions";

describe("sentryInitOptions", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.SENTRY_DSN;
    delete process.env.NEXT_PUBLIC_SENTRY_DSN;
    delete process.env.SENTRY_ENABLE_DEV;
    delete process.env.NEXT_PUBLIC_SENTRY_ENABLE_DEV;
    delete process.env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("returns undefined when no DSN is configured", () => {
    expect(resolveSentryDsn()).toBeUndefined();
    expect(resolveSentryEnabled()).toBe(false);
  });

  it("prefers SENTRY_DSN over NEXT_PUBLIC_SENTRY_DSN", () => {
    process.env.SENTRY_DSN = "https://server@o1.ingest.sentry.io/1";
    process.env.NEXT_PUBLIC_SENTRY_DSN = "https://public@o1.ingest.sentry.io/2";

    expect(resolveSentryDsn()).toBe("https://server@o1.ingest.sentry.io/1");
  });

  it("disables Sentry in test, e2e mock builds, and local dev by default", () => {
    const env = process.env as Record<string, string | undefined>;

    env.SENTRY_DSN = "https://example@o1.ingest.sentry.io/1";
    env.NODE_ENV = "test";

    expect(resolveSentryEnabled()).toBe(false);

    env.NODE_ENV = "production";
    env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED = "1";

    expect(resolveSentryEnabled()).toBe(false);

    env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED = "0";
    env.NODE_ENV = "development";

    expect(resolveSentryEnabled()).toBe(false);

    env.SENTRY_ENABLE_DEV = "1";

    expect(resolveSentryEnabled()).toBe(true);

    env.SENTRY_ENABLE_DEV = undefined;
    env.NEXT_PUBLIC_SENTRY_ENABLE_DEV = "1";

    expect(resolveSentryEnabled()).toBe(true);
  });

  it("enables Sentry in production when a DSN is set", () => {
    const env = process.env as Record<string, string | undefined>;

    env.NEXT_PUBLIC_SENTRY_DSN = "https://example@o1.ingest.sentry.io/1";
    env.NODE_ENV = "production";

    expect(resolveSentryEnabled()).toBe(true);
  });

  it("enables the managed Sentry tunnel when Sentry is enabled", () => {
    const env = process.env as Record<string, string | undefined>;

    env.NEXT_PUBLIC_SENTRY_DSN =
      "https://key@o4512232195883008.ingest.us.sentry.io/4512232199618560";
    env.NODE_ENV = "production";

    expect(buildBrowserSentryInitOptions().tunnel).toBe(true);
  });

  it("omits the browser tunnel when Sentry is disabled", () => {
    expect(buildBrowserSentryInitOptions().tunnel).toBeUndefined();
  });

  it("defaults replay sample rates to 10% sessions and 100% on error in production", () => {
    const env = process.env as Record<string, string | undefined>;

    env.NEXT_PUBLIC_SENTRY_DSN = "https://example@o1.ingest.sentry.io/1";
    env.NODE_ENV = "production";

    expect(resolveSentryReplaySessionSampleRate()).toBe(0.1);
    expect(resolveSentryReplayOnErrorSampleRate()).toBe(1);
  });

  it("uses full session replay sampling in development when Sentry dev is enabled", () => {
    const env = process.env as Record<string, string | undefined>;

    env.NEXT_PUBLIC_SENTRY_DSN = "https://example@o1.ingest.sentry.io/1";
    env.NODE_ENV = "development";
    env.SENTRY_ENABLE_DEV = "1";

    expect(resolveSentryReplaySessionSampleRate()).toBe(1);
  });

  it("when browser terminates a timer callback, beforeSend drops the event", () => {
    const error = new Error("callback `timer callback` was terminated");
    const event = { message: error.message } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when GTM YouTube integration throws getDuration, beforeSend drops the event", () => {
    const error = new TypeError("a.getDuration is not a function");
    error.stack = [
      "TypeError: a.getDuration is not a function",
      "    at f (https://www.googletagmanager.com/gtag/js?id=GTM-NCP5CSG:908:224)",
    ].join("\n");

    const event = { message: error.message } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when Firefox reports an exponent parse error on the document, beforeSend drops the event", () => {
    const message = "Non-number found after exponent indicator";
    const error = new SyntaxError(message);
    const event = {
      message: `SyntaxError: ${message}`,
      exception: {
        values: [
          {
            type: "SyntaxError",
            value: message,
            stacktrace: {
              frames: [
                { filename: "https://www.filtermydisco.gs/", lineno: 1 },
              ],
            },
          },
        ],
      },
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when React DOM removeChild fails without app frames, beforeSend drops the event", () => {
    const message =
      "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.";
    const error = new DOMException(message, "NotFoundError");
    const event = {
      message,
      exception: {
        values: [
          {
            type: "NotFoundError",
            value: message,
            stacktrace: {
              frames: [
                {
                  filename:
                    "node_modules/next/dist/compiled/react-dom/cjs/react-dom-client.production.js",
                  lineno: 10309,
                },
              ],
            },
          },
        ],
      },
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when appendChild inline script syntax fails without a script frame, beforeSend drops the event", () => {
    const message =
      "Failed to execute 'appendChild' on 'Node': Unexpected identifier 'as'";
    const error = new SyntaxError(message);
    const event = {
      message,
      exception: {
        values: [
          {
            type: "SyntaxError",
            value: message,
            stacktrace: {
              frames: [
                { filename: "https://www.filtermydisco.gs/", lineno: 1 },
              ],
            },
          },
        ],
      },
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when a wallet extension injects window.ethereum on the document, beforeSend drops the event", () => {
    const message =
      "undefined is not an object (evaluating 'window.ethereum.selectedAddress = undefined')";
    const error = new TypeError(message);
    const event = {
      message: `TypeError: ${message}`,
      exception: {
        values: [
          {
            type: "TypeError",
            value: message,
            stacktrace: {
              frames: [
                { filename: "https://www.filtermydisco.gs/mosaic", lineno: 1 },
              ],
            },
          },
        ],
      },
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when a browser extension references __firefox__ on the document, beforeSend drops the event", () => {
    const message = "Can't find variable: __firefox__";
    const error = new ReferenceError(message);
    const event = {
      message: `ReferenceError: ${message}`,
      exception: {
        values: [
          {
            type: "ReferenceError",
            value: message,
            stacktrace: {
              frames: [
                { filename: "https://www.filtermydisco.gs/", lineno: 1 },
              ],
            },
          },
        ],
      },
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBeNull();
  });

  it("when an app script throws the exponent parse error, beforeSend keeps the event", () => {
    const message = "Non-number found after exponent indicator";
    const error = new SyntaxError(message);
    error.stack = [
      `SyntaxError: ${message}`,
      "    at parsePayload (https://www.filtermydisco.gs/_next/static/chunks/app.js:10:5)",
    ].join("\n");
    const event = {
      exception: {
        values: [
          {
            type: "SyntaxError",
            value: message,
            stacktrace: {
              frames: [
                {
                  filename:
                    "https://www.filtermydisco.gs/_next/static/chunks/app.js",
                  lineno: 10,
                },
              ],
            },
          },
        ],
      },
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: error })).toBe(event);
  });

  it("when a script DOM error event is rejected, beforeSend drops the event", () => {
    const domError = new Event("error");
    const event = {
      message:
        "Event: Event `Event` (type=error) captured as promise rejection",
    } as ErrorEvent;

    expect(sentryBeforeSend(event, { originalException: domError })).toBeNull();
  });

  it("reads replay sample rates from NEXT_PUBLIC env overrides", () => {
    const env = process.env as Record<string, string | undefined>;

    env.NEXT_PUBLIC_SENTRY_DSN = "https://example@o1.ingest.sentry.io/1";
    env.NODE_ENV = "production";
    env.NEXT_PUBLIC_SENTRY_REPLAYS_SESSION_SAMPLE_RATE = "0.25";
    env.NEXT_PUBLIC_SENTRY_REPLAYS_ON_ERROR_SAMPLE_RATE = "0.5";

    expect(resolveSentryReplaySessionSampleRate()).toBe(0.25);
    expect(resolveSentryReplayOnErrorSampleRate()).toBe(0.5);
  });
});
