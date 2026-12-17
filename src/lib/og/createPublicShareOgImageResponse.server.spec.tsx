import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";

class MockImageResponse {
  static calls: [unknown, unknown][] = [];

  element: unknown;

  options: unknown;

  constructor(element: unknown, options: unknown) {
    MockImageResponse.calls.push([element, options]);
    this.element = element;
    this.options = options;
  }
}

jest.mock("next/og", () => ({
  ImageResponse: MockImageResponse,
}));

jest.mock("src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server", () => ({
  embedDiscogsCoverUrlsForPublicShareOg: jest.fn(),
}));

jest.mock("src/lib/og/loadDmSansOgFonts.server", () => ({
  loadDmSansOgFonts: jest.fn(),
}));

jest.mock("src/lib/og/publicShareOgImage", () => ({
  PublicShareOgImage: () => null,
}));

describe("createPublicShareOgImageResponse", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    MockImageResponse.calls = [];
  });

  it("embeds cover urls and returns an ImageResponse with fonts and dimensions", async () => {
    const embedModule = jest.requireMock<
      typeof import("src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server")
    >("src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server");
    const fontsModule = jest.requireMock<
      typeof import("src/lib/og/loadDmSansOgFonts.server")
    >("src/lib/og/loadDmSansOgFonts.server");

    jest
      .mocked(embedModule.embedDiscogsCoverUrlsForPublicShareOg)
      .mockResolvedValue(["data:image/jpeg;base64,embedded"]);
    jest.mocked(fontsModule.loadDmSansOgFonts).mockResolvedValue([
      {
        name: "DM Sans",
        data: new ArrayBuffer(8),
        weight: 400,
        style: "normal",
      },
    ]);

    const { createPublicShareOgImageResponse } = await import(
      "src/lib/og/createPublicShareOgImageResponse.server"
    );

    const props = {
      title: "Night crate",
      username: "collector",
      coverThumbUrls: ["https://i.discogs.com/a.jpg"],
      itemCount: 12,
      itemNoun: "release" as const,
      kind: "crate" as const,
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const response = await createPublicShareOgImageResponse(props);

    expect(
      embedModule.embedDiscogsCoverUrlsForPublicShareOg,
    ).toHaveBeenCalledWith(props.coverThumbUrls);
    expect(response).toBeInstanceOf(MockImageResponse);

    const [element, options] = MockImageResponse.calls[0] ?? [];
    expect(React.isValidElement(element)).toBe(true);
    expect(options).toEqual(
      expect.objectContaining({
        width: 1200,
        height: 630,
        fonts: expect.arrayContaining([
          expect.objectContaining({ name: "DM Sans" }),
        ]),
      }),
    );
  });

  it("when embed returns only empty strings, passes an empty cover list for the text-only OG layout", async () => {
    const embedModule = jest.requireMock<
      typeof import("src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server")
    >("src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server");
    const fontsModule = jest.requireMock<
      typeof import("src/lib/og/loadDmSansOgFonts.server")
    >("src/lib/og/loadDmSansOgFonts.server");

    jest
      .mocked(embedModule.embedDiscogsCoverUrlsForPublicShareOg)
      .mockResolvedValue(["", "  "]);
    jest.mocked(fontsModule.loadDmSansOgFonts).mockResolvedValue([]);

    const { createPublicShareOgImageResponse } = await import(
      "src/lib/og/createPublicShareOgImageResponse.server"
    );

    await createPublicShareOgImageResponse({
      title: "Fallback crate",
      username: null,
      coverThumbUrls: [
        "https://i.discogs.com/missing.jpg",
        "https://i.discogs.com/missing-2.jpg",
      ],
      itemCount: 4,
      itemNoun: "release",
      kind: "crate",
      updatedAt: null,
    });

    const [element] = MockImageResponse.calls[0] ?? [];
    expect(React.isValidElement(element)).toBe(true);
    expect(
      (element as React.ReactElement<{ coverThumbUrls: string[] }>).props
        .coverThumbUrls,
    ).toEqual([]);
  });
});
