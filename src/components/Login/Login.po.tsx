jest.mock("src/components/Page/PageFooter.server", () => {
  const { SITE_NAME } = require("src/constants/siteMetadata");

  return {
    PageFooter: () => (
      <>
        <div data-testid="fmdPageFooterFun">
          <p>Community stats</p>
          <p>Live totals from collectors using {SITE_NAME}.</p>
          <p>128</p>
          <p>Crates created</p>
        </div>
        <footer>
          <a href="/about">About</a>
          <a href="/about#support">Contribute to the project</a>
        </footer>
      </>
    ),
  };
});

import { PageFooter } from "src/components/Page/PageFooter.server";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import { HOME_SAMPLE_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";
import type { AuthState } from "src/context/auth.context";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";
import { Login } from "./Login.component";

export class LoginPageObject extends BasePageObject {
  public testId = "fmdLogin";
  public layoutTestId = "fmdPublicAuthLayout";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  renderLogin(authInitialState?: AuthState): RenderResult {
    return render(
      <PublicAuthLayout currentPage="home" footer={<PageFooter />}>
        <Login
          publicSamplePlaylistPath={HOME_SAMPLE_PUBLIC_PLAYLIST_PATH}
          publicSampleCratePath={LOGIN_DEMO_PUBLIC_CRATE_PATH}
        />
      </PublicAuthLayout>,
      {
        skipInitialAuthCheck: true,
        ...(authInitialState !== undefined ? { authInitialState } : {}),
      },
    );
  }
}
