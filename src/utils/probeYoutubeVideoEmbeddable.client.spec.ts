import { describe, expect, it, jest } from "@jest/globals";
import { probeYoutubeVideoEmbeddable } from "src/utils/probeYoutubeVideoEmbeddable.client";
import { buildClientYoutubeEmbedUrl } from "src/utils/releasePlayback";

describe("probeYoutubeVideoEmbeddable", () => {
  it("when the embed reports onError 150, resolves not_embeddable", async () => {
    jest.useFakeTimers();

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

    iframe?.contentWindow?.postMessage(
      JSON.stringify({ event: "onError", info: 150 }),
      "*",
    );

    await expect(promise).resolves.toBe("not_embeddable");
    expect(document.querySelector("iframe")).toBeNull();

    jest.useRealTimers();
  });

  it("when the embed fires onReady, resolves embeddable", async () => {
    jest.useFakeTimers();

    const promise = probeYoutubeVideoEmbeddable("dQw4w9WgXcQ");

    await Promise.resolve();

    const iframe = document.querySelector("iframe");

    iframe?.contentWindow?.postMessage(
      JSON.stringify({ event: "onReady" }),
      "*",
    );

    await expect(promise).resolves.toBe("embeddable");
    jest.useRealTimers();
  });
});
