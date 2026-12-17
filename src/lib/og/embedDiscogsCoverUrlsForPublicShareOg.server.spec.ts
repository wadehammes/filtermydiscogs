import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import sharp from "sharp";
import { FMD_HTTP_USER_AGENT } from "src/constants/siteMetadata";
import { embedDiscogsCoverUrlsForPublicShareOg } from "src/lib/og/embedDiscogsCoverUrlsForPublicShareOg.server";

const discogsUrl = "https://i.discogs.com/example-cover.jpeg";

let fixtureJpegBytes: ArrayBuffer;

const createDiscogsFetchResponse = () =>
  ({
    ok: true,
    status: 200,
    headers: new Headers({ "content-type": "image/jpeg" }),
    arrayBuffer: async () => fixtureJpegBytes,
  }) as Response;

describe("embedDiscogsCoverUrlsForPublicShareOg", () => {
  beforeAll(async () => {
    const bytes = await sharp({
      create: {
        width: 8,
        height: 8,
        channels: 3,
        background: { b: 30, g: 20, r: 10 },
      },
    })
      .jpeg()
      .toBuffer();

    fixtureJpegBytes = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(createDiscogsFetchResponse());
  });

  it("when Discogs returns image bytes, embeds each url as a jpeg data uri", async () => {
    const embedded = await embedDiscogsCoverUrlsForPublicShareOg([
      discogsUrl,
      discogsUrl,
    ]);

    expect(jest.mocked(globalThis.fetch).mock.calls.length).toBe(2);
    expect(embedded[0]).toMatch(/^data:image\/jpeg;base64,/);
    expect(embedded[1]).toMatch(/^data:image\/jpeg;base64,/);
    expect(embedded[0]?.length).toBeGreaterThan(30);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      "https://i.discogs.com/example-cover.jpeg",
      {
        headers: { "User-Agent": FMD_HTTP_USER_AGENT },
      },
    );
  });

  it("when fetch fails, returns an empty slot for that url", async () => {
    jest.mocked(globalThis.fetch).mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Headers(),
      arrayBuffer: async () => new ArrayBuffer(0),
    } as Response);

    await expect(
      embedDiscogsCoverUrlsForPublicShareOg([
        discogsUrl,
        "https://evil.test/x.jpg",
      ]),
    ).resolves.toEqual(["", ""]);
  });

  it("when content-length exceeds the cap, returns an empty slot", async () => {
    jest.mocked(globalThis.fetch).mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-length": String(3 * 1024 * 1024) }),
      arrayBuffer: async () => fixtureJpegBytes,
    } as Response);

    await expect(
      embedDiscogsCoverUrlsForPublicShareOg([discogsUrl]),
    ).resolves.toEqual([""]);
  });

  it("when the response body is empty, returns an empty slot", async () => {
    jest.mocked(globalThis.fetch).mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "image/jpeg" }),
      arrayBuffer: async () => new ArrayBuffer(0),
    } as Response);

    await expect(
      embedDiscogsCoverUrlsForPublicShareOg([discogsUrl]),
    ).resolves.toEqual([""]);
  });

  it("when fetch throws, returns an empty slot", async () => {
    jest.mocked(globalThis.fetch).mockRejectedValue(new Error("network down"));

    await expect(
      embedDiscogsCoverUrlsForPublicShareOg([discogsUrl]),
    ).resolves.toEqual([""]);
  });
});
