"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import {
  type SUPPORT_PROJECT_ABOUT_PATH,
  SUPPORT_PROJECT_DONATE_PATH,
} from "src/constants/supportProjectToast.constants";
import { runSupportProjectNavLinkSamePathNavigation } from "src/utils/supportProjectNavLinkClick";

export type SupportProjectNavLinkProps = Omit<
  ComponentProps<typeof Link>,
  "href"
> & {
  donatePath?:
    | typeof SUPPORT_PROJECT_DONATE_PATH
    | typeof SUPPORT_PROJECT_ABOUT_PATH;
};

export const SupportProjectNavLink = ({
  children,
  donatePath = SUPPORT_PROJECT_DONATE_PATH,
  onClick,
  ...props
}: SupportProjectNavLinkProps) => {
  const router = useRouter();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);

    if (event.defaultPrevented) {
      return;
    }

    runSupportProjectNavLinkSamePathNavigation({
      currentPathname: window.location.pathname,
      targetHref: donatePath,
      event,
      push: router.push,
    });
  };

  return (
    <Link href={donatePath} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
};
