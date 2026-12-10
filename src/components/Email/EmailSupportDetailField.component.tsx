import { Text } from "react-email";
import { emailClasses } from "src/components/Email/emailClasses";

export type EmailSupportDetailFieldProps = {
  label: string;
  value: string;
};

export const EmailSupportDetailField = ({
  label,
  value,
}: EmailSupportDetailFieldProps) => (
  <>
    <Text className={emailClasses.supportFieldLabel}>{label}</Text>
    <Text className={emailClasses.supportFieldValue}>{value}</Text>
  </>
);

export type EmailSupportMessageSectionProps = {
  heading: string;
  message: string;
};

export const EmailSupportMessageSection = ({
  heading,
  message,
}: EmailSupportMessageSectionProps) => (
  <>
    <Text className={emailClasses.supportMessageHeading}>{heading}</Text>
    <Text className={emailClasses.supportMessageBlock}>{message}</Text>
  </>
);
