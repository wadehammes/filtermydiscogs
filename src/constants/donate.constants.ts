import { SITE_NAME } from "src/constants/siteMetadata";
import {
  SUPPORT_PROJECT_ABOUT_PATH,
  SUPPORT_PROJECT_DONATE_PATH,
} from "src/constants/supportProjectToast.constants";

export const DONATION_PRESET_AMOUNTS_CENTS = [200, 500, 1000, 2500] as const;

export const DONATION_MIN_CENTS = 100;

export const DONATION_MAX_CENTS = 1_000_000;

export const DONATION_MIN_DOLLARS = DONATION_MIN_CENTS / 100;

export const DONATION_MAX_DOLLARS = DONATION_MAX_CENTS / 100;

export const isDonationPresetAmount = (
  amountCents: number,
): amountCents is (typeof DONATION_PRESET_AMOUNTS_CENTS)[number] =>
  (DONATION_PRESET_AMOUNTS_CENTS as readonly number[]).includes(amountCents);

export const DONATION_SUCCESS_QUERY_PARAM = "donated";

export const DONATION_SUCCESS_QUERY_VALUE = "1";

export const DONATION_PRODUCT = {
  name: `Support ${SITE_NAME}`,
  description: `Thank you for helping keep ${SITE_NAME} free.`,
};

export const DONATION_STRIPE_CHECKOUT_NOTE =
  "Secure checkout powered by Stripe.";

export type DonationCheckoutReturnTo = "about" | "settings";

export const getDonateCheckoutUrls = (
  siteUrl: string,
  returnTo: DonationCheckoutReturnTo = "about",
) => {
  if (returnTo === "settings") {
    const settingsSupportPath = `${siteUrl}${SUPPORT_PROJECT_DONATE_PATH}`;
    return {
      successUrl: `${settingsSupportPath}&${DONATION_SUCCESS_QUERY_PARAM}=${DONATION_SUCCESS_QUERY_VALUE}`,
      cancelUrl: settingsSupportPath,
    };
  }

  return {
    successUrl: `${siteUrl}/about?${DONATION_SUCCESS_QUERY_PARAM}=${DONATION_SUCCESS_QUERY_VALUE}#support`,
    cancelUrl: `${siteUrl}${SUPPORT_PROJECT_ABOUT_PATH}`,
  };
};

export const getDonateRequestSiteUrl = (request: {
  headers: { get(name: string): string | null };
  nextUrl: { origin: string };
}): string => {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    request.headers.get("origin") ||
    request.nextUrl.origin
  );
};
