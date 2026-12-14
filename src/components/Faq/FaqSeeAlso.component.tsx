"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import type { SiteFaqSeeAlsoLink } from "src/constants/faqAnswerShape.constants";
import { replacePathHash, splitPathHashHref } from "src/utils/hashNavigation";
import styles from "./Faq.module.css";

type FaqSeeAlsoProps = {
  entryId: string;
  links: readonly SiteFaqSeeAlsoLink[];
  onHashNavigate: () => void;
};

export const FaqSeeAlso = ({
  entryId,
  links,
  onHashNavigate,
}: FaqSeeAlsoProps) => {
  const pathname = usePathname();

  if (links.length === 0) {
    return null;
  }

  const headingId = `faq-${entryId}-see-also`;

  const handleLinkClick =
    (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
      const target = splitPathHashHref(href);

      if (pathname !== target.pathname || !target.hash) {
        return;
      }

      if (
        (event.button ?? 0) !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      event.preventDefault();
      replacePathHash({
        pathname: target.pathname,
        hash: target.hash,
        search: target.search,
      });
      onHashNavigate();
    };

  return (
    <nav aria-labelledby={headingId} className={styles.seeAlso}>
      <p className={styles.seeAlsoHeading} id={headingId}>
        Related
      </p>
      <ul className={styles.seeAlsoList}>
        {links.map((link) => (
          <li key={link.href}>
            <Link
              className={styles.seeAlsoLink}
              href={link.href}
              onClick={handleLinkClick(link.href)}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};
