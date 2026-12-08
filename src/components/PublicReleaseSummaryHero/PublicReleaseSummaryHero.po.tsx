import { api } from "src/api/urls";
import { PublicReleaseSummaryHero } from "src/components/PublicReleaseSummaryHero/PublicReleaseSummaryHero.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import type { DiscogsRelease } from "src/types";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

jest.mock("src/api/urls");

export class PublicReleaseSummaryHeroPageObject extends BasePageObject {
  readonly mockApi = jest.mocked(api);

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.setupMocks();
  }

  setupMocks(): void {
    process.env.NEXT_PUBLIC_SITE_URL = "https://filtermydisco.gs";
    if (!jest.isMockFunction(this.mockApi.discogsRelease)) {
      Object.assign(this.mockApi, {
        discogsRelease: jest.fn(),
      });
    }
    jest
      .mocked(this.mockApi.discogsRelease)
      .mockResolvedValue(
        discogsReleaseJsonFactory.withTracklistAndVideos({ id: 249504 }),
      );
  }

  resetSiteUrlEnv(): void {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  }

  renderHero(
    release: DiscogsRelease,
    titleId = "public-release-modal-title",
    onClose: () => void = () => undefined,
  ): RenderResult {
    return render(
      <PublicReleaseSummaryHero
        release={release}
        titleId={titleId}
        onClose={onClose}
      />,
    );
  }
}
