import {
  WelcomeSignupEmailTemplate,
  type WelcomeSignupEmailTemplateProps,
} from "src/components/Email/WelcomeSignupEmailTemplate.component";

export default Object.assign(WelcomeSignupEmailTemplate, {
  PreviewProps: {
    baseUrl: "https://www.filtermydisco.gs",
    contactEmail: "noise@filtermydiscogs",
    username: "crate-digger",
  } satisfies WelcomeSignupEmailTemplateProps,
});
