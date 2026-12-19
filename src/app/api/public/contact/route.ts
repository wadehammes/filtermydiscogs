import { type NextRequest, NextResponse } from "next/server";
import { getVerifiedUserFromRequest } from "src/lib/auth-request";
import { runContactRouteSideEffect } from "src/lib/contactRouteSideEffects.server";
import {
  getIpRateLimitResponse,
  PUBLIC_CONTACT_FORM_RATE_LIMIT_CONFIG,
} from "src/lib/ip-rate-limit";
import { sendContactFormEmails } from "src/lib/sendContactFormEmails.server";
import { sendContactFormSlackNotification } from "src/lib/sendContactFormSlackNotification.server";
import { publicContactFormBodySchema } from "src/lib/validation/contactForm.schemas";
import { parseRequestBody } from "src/lib/validation/parseRequestBody";
import { definedProps } from "src/utils/definedProps";

const PUBLIC_CONTACT_ROUTE = "/api/public/contact";

export async function POST(request: NextRequest) {
  const rateLimitResponse = getIpRateLimitResponse(
    request,
    PUBLIC_CONTACT_FORM_RATE_LIMIT_CONFIG,
  );

  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const verified = await getVerifiedUserFromRequest(request);
  if ("error" in verified) {
    return verified.error;
  }

  const parsedBody = await parseRequestBody(
    request,
    publicContactFormBodySchema,
    { invalidJsonMessage: "Invalid JSON body" },
  );

  if ("error" in parsedBody) {
    return NextResponse.json({ error: parsedBody.error }, { status: 400 });
  }

  const body = parsedBody.data;
  const verifiedUser = verified.user;

  const notificationInput = {
    ...body,
    ...definedProps({
      username: verifiedUser.username,
      discogsUserId: String(verifiedUser.userId),
    }),
  };

  runContactRouteSideEffect(
    Promise.all([
      sendContactFormEmails(notificationInput),
      sendContactFormSlackNotification(notificationInput),
    ]).then(() => undefined),
    "Contact form notification failed:",
    PUBLIC_CONTACT_ROUTE,
  );

  return NextResponse.json({ success: true });
}
