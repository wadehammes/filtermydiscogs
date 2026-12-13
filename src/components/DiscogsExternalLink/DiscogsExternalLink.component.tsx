"use client";

import classNames from "classnames";
import type { MouseEvent, ReactNode } from "react";
import { getDiscogsReleaseUrl } from "src/components/DiscogsExternalLink/getDiscogsReleaseUrl";
import { IconButtonLink } from "src/components/IconButton/IconButtonLink.component";
import { ModalToolbarLink } from "src/components/ModalToolbar/ModalToolbar.component";
import ExternalLinkIcon from "src/styles/icons/external-link-thin.svg";
import textActionStyles from "src/styles/modules/text-action.module.css";
import type { DiscogsRelease } from "src/types";
import { definedProps } from "src/utils/definedProps";

export type DiscogsExternalLinkVariant = "icon" | "toolbar" | "text";

export interface DiscogsExternalLinkProps {
  href: string;
  variant: DiscogsExternalLinkVariant;
  className?: string | undefined;
  iconClassName?: string | undefined;
  label?: string;
  onClick?: (event: MouseEvent) => void;
}

const DEFAULT_LABEL = "View on Discogs";

export const DiscogsExternalLink = ({
  href,
  variant,
  className,
  iconClassName,
  label = DEFAULT_LABEL,
  onClick,
}: DiscogsExternalLinkProps) => {
  const externalLinkProps = {
    href,
    target: "_blank" as const,
    rel: "noopener noreferrer",
    title: label,
    ...definedProps({ onClick }),
  };

  const iconLinkProps = {
    ...externalLinkProps,
    "aria-label": label,
  };

  if (variant === "toolbar") {
    return (
      <ModalToolbarLink variant="external" {...iconLinkProps}>
        <ExternalLinkIcon />
      </ModalToolbarLink>
    );
  }

  if (variant === "icon") {
    return (
      <IconButtonLink
        variant="external"
        className={className}
        iconClassName={iconClassName}
        {...iconLinkProps}
      >
        <ExternalLinkIcon />
      </IconButtonLink>
    );
  }

  return (
    <a
      className={classNames(textActionStyles.primary, className)}
      {...externalLinkProps}
    >
      {label}
    </a>
  );
};

export interface DiscogsReleaseExternalLinkProps
  extends Omit<DiscogsExternalLinkProps, "href"> {
  release: DiscogsRelease;
  fallback?: ReactNode;
}

export const DiscogsReleaseExternalLink = ({
  release,
  fallback = null,
  ...props
}: DiscogsReleaseExternalLinkProps) => {
  const href = getDiscogsReleaseUrl(release);

  if (!href) {
    return fallback;
  }

  return <DiscogsExternalLink href={href} {...props} />;
};
