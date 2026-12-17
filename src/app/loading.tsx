"use client";

import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";

const ROOT_LOADING_TITLE_ID = "root-loading-title";

export default function RootLoading() {
  return (
    <main aria-labelledby={ROOT_LOADING_TITLE_ID}>
      <h1
        id={ROOT_LOADING_TITLE_ID}
        className={accessibilityStyles.visuallyHidden}
      >
        Loading
      </h1>
      <PageLoader message="Loading..." size="3xl" fullHeight />
    </main>
  );
}
