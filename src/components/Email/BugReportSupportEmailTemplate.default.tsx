import {
  BugReportSupportEmailTemplate,
  type BugReportSupportEmailTemplateProps,
} from "src/components/Email/BugReportSupportEmailTemplate.component";

export default Object.assign(BugReportSupportEmailTemplate, {
  PreviewProps: {
    baseUrl: "https://www.filtermydisco.gs",
    contactEmail: "noise@filtermydiscogs",
    message: "Preview: command palette preview count looks wrong.",
    feedbackSourceTag: "collection_command",
    reporterName: "Wax",
    reporterEmail: "wax@example.com",
    username: "crate-digger",
    discogsUserId: "42",
  } satisfies BugReportSupportEmailTemplateProps,
});
