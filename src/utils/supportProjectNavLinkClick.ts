import type { MouseEvent } from "react";
import {
  navigateToPathHash,
  splitPathHashHref,
} from "src/utils/hashNavigation";

export const isModifiedPrimaryClick = (
  event: Pick<
    MouseEvent<HTMLAnchorElement>,
    "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey"
  >,
) =>
  (event.button ?? 0) !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;

type SamePathNavigationArgs = {
  currentPathname: string;
  targetHref: string;
  event: Pick<
    MouseEvent<HTMLAnchorElement>,
    "defaultPrevented" | "preventDefault"
  > &
    Pick<
      MouseEvent<HTMLAnchorElement>,
      "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey"
    >;
  push: (href: string) => void;
  scrollToHash?: typeof navigateToPathHash;
};

export const runSupportProjectNavLinkSamePathNavigation = ({
  currentPathname,
  targetHref,
  event,
  push,
  scrollToHash = navigateToPathHash,
}: SamePathNavigationArgs) => {
  const supportTarget = splitPathHashHref(targetHref);

  if (currentPathname !== supportTarget.pathname) {
    return;
  }

  if (isModifiedPrimaryClick(event)) {
    return;
  }

  event.preventDefault();

  if (supportTarget.hash) {
    scrollToHash({
      href: targetHref,
      currentPathname,
      router: { push },
      event,
    });
    return;
  }

  push(supportTarget.href);
};
