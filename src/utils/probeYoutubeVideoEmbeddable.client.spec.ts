import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { dispatchYoutubeEmbedIframeMessage } from "src/tests/utils/dispatchYoutubeEmbedIframeMessage";
import { probeYoutubeVideoEmbeddable } from "src/utils/probeYoutubeVideoEmbeddable.client";
import { buildClientYoutubeEmbedUrl } from "src/utils/releasePlayback";

describe("probeYoutubeVideoEmbeddable", () => {
  beforeEach(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    for (const iframe of document.querySelectorAll("iframe")) {
      iframe.remove();
    }

    jest.useRealTimers();
  });
  it("when the embed reports onError 150, resolves not_embeddable", async () => {
    const promise = probeYoutubeVideoEmbeddable("7vKGCrd9RFk");

    await Promise.resolve();

    const iframe = document.querySelector("iframe");

    expect(iframe).not.toBeNull();
    expect(iframe?.src).toBe(
      buildClientYoutubeEmbedUrl({
        videoId: "7vKGCrd9RFk",
        autoplay: false,
      }),
    );

    dispatchYoutubeEmbedIframeMessage(iframe as HTMLIFrameElement, {
      event: "onError",
      info: 150,
    });

    await expect(promise).resolves.toBe("not_embeddable");
    expect(document.querySelector("iframe")).toBeNull();
  });

  it("when the embed fires onReady, resolves embeddable", async () => {
    const promise = probeYoutubeVideoEmbeddable("dQw4w9WgXcQ");

    await Promise.resolve();

    const iframe = document.querySelector("iframe");

    dispatchYoutubeEmbedIframeMessage(iframe as HTMLIFrameElement, {
      event: "onReady",
    });

    await expect(promise).resolves.toBe("embeddable");
  });
});
