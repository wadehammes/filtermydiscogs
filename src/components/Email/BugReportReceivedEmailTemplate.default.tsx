import {
  BugReportReceivedEmailTemplate,
  type BugReportReceivedEmailTemplateProps,
} from "src/components/Email/BugReportReceivedEmailTemplate.component";

export default Object.assign(BugReportReceivedEmailTemplate, {
  PreviewProps: {
    baseUrl: "https://www.filtermydisco.gs",
    contactEmail: "noise@filtermydiscogs",
    username: "crate-digger",
  } satisfies BugReportReceivedEmailTemplateProps,
});
