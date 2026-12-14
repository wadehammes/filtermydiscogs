"use client";

import Link from "next/link";
import { Fragment } from "react";
import type { SiteFaqAnswerPart } from "src/constants/faqAnswerShape.constants";
import styles from "./Faq.module.css";

type FaqAnswerBodyProps = {
  parts: readonly SiteFaqAnswerPart[];
};

export const FaqAnswerBody = ({ parts }: FaqAnswerBodyProps) => (
  <p className={styles.answer}>
    {parts.map((part, index) =>
      part.type === "text" ? (
        <Fragment key={`text-${index}`}>{part.text}</Fragment>
      ) : (
        <Link
          key={`link-${index}`}
          className={styles.inlineLink}
          href={part.href}
        >
          {part.label}
        </Link>
      ),
    )}
  </p>
);
