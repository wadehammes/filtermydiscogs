import {
  ContactFormSupportEmailTemplate,
  type ContactFormSupportEmailTemplateProps,
} from "src/components/Email/ContactFormSupportEmailTemplate.component";

export default Object.assign(ContactFormSupportEmailTemplate, {
  PreviewProps: {
    baseUrl: "https://www.filtermydisco.gs",
    category: "general",
    message:
      "Love the mosaic view. Any chance filters could stick when I switch back to the grid?",
    name: "Jamie Crate",
    reporterEmail: "jamie@example.com",
  } satisfies ContactFormSupportEmailTemplateProps,
});
