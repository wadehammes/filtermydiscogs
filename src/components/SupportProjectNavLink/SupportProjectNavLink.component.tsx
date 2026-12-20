"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import {
  type SUPPORT_PROJECT_ABOUT_PATH,
  SUPPORT_PROJECT_DONATE_PATH,
} from "src/constants/supportProjectToast.constants";
import {
  navigateToPathHash,
  splitPathHashHref,
} from "src/utils/hashNavigation";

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
  const supportTarget = splitPathHashHref(donatePath);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);

    if (event.defaultPrevented) {
      return;
    }

    const currentPathname = window.location.pathname;

    if (currentPathname !== supportTarget.pathname) {
      return;
    }

    event.preventDefault();

    if (supportTarget.hash) {
      navigateToPathHash({
        href: donatePath,
        currentPathname,
        router,
        event,
      });
      return;
    }

    router.push(supportTarget.href);
  };

  return (
    <Link href={donatePath} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
};
