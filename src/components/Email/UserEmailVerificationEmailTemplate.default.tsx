import {
  UserEmailVerificationEmailTemplate,
  type UserEmailVerificationEmailTemplateProps,
} from "src/components/Email/UserEmailVerificationEmailTemplate.component";

export default Object.assign(UserEmailVerificationEmailTemplate, {
  PreviewProps: {
    baseUrl: "https://www.filtermydisco.gs",
    confirmUrl:
      "https://www.filtermydisco.gs/api/user/email-verification/confirm?token=preview",
    contactEmail: "noise@filtermydiscogs",
  } satisfies UserEmailVerificationEmailTemplateProps,
});
