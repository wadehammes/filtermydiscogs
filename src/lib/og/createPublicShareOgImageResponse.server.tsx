import { ImageResponse } from "next/og";
import { embedDiscogsCoverUrlsForPublicShareOg } from "src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server";
import { loadDmSansOgFonts } from "src/lib/og/loadDmSansOgFonts.server";
import {
  PublicShareOgImage,
  type PublicShareOgImageProps,
} from "src/lib/og/publicShareOgImage";

export const createPublicShareOgImageResponse = async (
  props: PublicShareOgImageProps,
) => {
  const embeddedCoverUrls = await embedDiscogsCoverUrlsForPublicShareOg(
    props.coverThumbUrls,
  );
  const coverThumbUrls = embeddedCoverUrls.filter(
    (url) => url.trim().length > 0,
  );

  return new ImageResponse(
    <PublicShareOgImage {...props} coverThumbUrls={coverThumbUrls} />,
    {
      fonts: await loadDmSansOgFonts(),
      height: 630,
      width: 1200,
    },
  );
};
