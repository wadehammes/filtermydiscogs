import "server-only";

import sharp from "sharp";
import { FMD_HTTP_USER_AGENT } from "src/constants/siteMetadata";
import {
  discogsCdnKindFromHostname,
  fetchDiscogsCdnImage,
  parseAllowedDiscogsImageUrl,
} from "src/lib/discogs-image-proxy-url";

const MAX_OG_COVER_BYTES = 2 * 1024 * 1024;
const OG_COVER_EDGE_PX = 320;
const OG_COVER_JPEG_QUALITY = 85;

const toJpegDataUri = async (body: ArrayBuffer): Promise<string> => {
  const jpeg = await sharp(Buffer.from(body))
    .resize(OG_COVER_EDGE_PX, OG_COVER_EDGE_PX, {
      fit: "cover",
      withoutEnlargement: true,
    })
    .jpeg({ quality: OG_COVER_JPEG_QUALITY })
    .toBuffer();

  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
};

const embedOneDiscogsCoverUrlForPublicShareOg = async (
  url: string,
): Promise<string> => {
  const parsed = parseAllowedDiscogsImageUrl(url);
  if (!parsed) {
    return "";
  }

  try {
    const cdn = discogsCdnKindFromHostname(parsed.hostname);
    if (!cdn) {
      return "";
    }

    const response = await fetchDiscogsCdnImage({
      cdn,
      path: `${parsed.pathname}${parsed.search}`,
      init: {
        headers: {
          "User-Agent": FMD_HTTP_USER_AGENT,
        },
      },
    });

    if (!response.ok) {
      return "";
    }

    const contentLength = response.headers.get("content-length");
    if (
      contentLength &&
      Number.parseInt(contentLength, 10) > MAX_OG_COVER_BYTES
    ) {
      return "";
    }

    const body = await response.arrayBuffer();
    if (body.byteLength === 0 || body.byteLength > MAX_OG_COVER_BYTES) {
      return "";
    }

    return await toJpegDataUri(body);
  } catch {
    return "";
  }
};

export const embedDiscogsCoverUrlsForPublicShareOg = async (
  urls: readonly string[],
): Promise<string[]> =>
  Promise.all(urls.map((url) => embedOneDiscogsCoverUrlForPublicShareOg(url)));
