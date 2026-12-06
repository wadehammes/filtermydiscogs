import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { MOSAIC_CONSTANTS } from "src/constants/mosaic";
import { basicInformationFactory } from "src/tests/factories/BasicInformation.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";

const mockTrackMosaicDownload = jest.fn();
const mockTrackMosaicError = jest.fn();
const mockReportMosaicFailureToSentry = jest.fn();
type OptimizedImageLoader = ReturnType<
  typeof import("src/utils/imageLoader")["createOptimizedImageLoader"]
>;

const mockImageLoader = jest.fn<OptimizedImageLoader>();

jest.mock("src/analytics/productAnalyticsEvents", () => ({
  trackMosaicDownload: (...args: unknown[]) => mockTrackMosaicDownload(...args),
  trackMosaicError: (...args: unknown[]) => mockTrackMosaicError(...args),
}));

jest.mock("src/lib/sentry/reportMosaicFailure", () => ({
  reportMosaicFailureToSentry: (...args: unknown[]) =>
    mockReportMosaicFailureToSentry(...args),
}));

jest.mock("src/utils/imageLoader", () => ({
  createOptimizedImageLoader: () => mockImageLoader,
  getCacheMemoryUsage: jest.fn(),
  getCircuitBreakerStatus: jest.fn(),
}));

const { generateMosaicImage } = jest.requireActual<
  typeof import("src/utils/generateMosaicImage")
>("src/utils/generateMosaicImage");

const buildCanvas = () => {
  const calls: Record<string, unknown>[] = [];
  const ctx = {
    fillStyle: "",
    fillRect: jest.fn(),
    strokeStyle: "",
    lineWidth: 0,
    strokeRect: jest.fn(),
    font: "",
    textAlign: "",
    textBaseline: "",
    fillText: jest.fn(),
    measureText: jest.fn(() => ({ width: 42 })),
    drawImage: jest.fn(),
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: jest.fn(() => ctx),
    toBlob: (
      callback: (blob: Blob | null) => void,
      _mime?: string,
      _quality?: number,
    ) => {
      callback(new Blob(["x"]));
    },
  };

  return { canvas: canvas as unknown as HTMLCanvasElement, ctx, calls };
};

describe("generateMosaicImage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockImageLoader.mockResolvedValue({
      success: true,
      image: {} as HTMLImageElement,
    });
    jest.spyOn(URL, "createObjectURL").mockReturnValue("blob:mosaic");
    jest.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  it("when releases is empty, returns without tracking or loading images", async () => {
    const { canvas } = buildCanvas();

    await generateMosaicImage(canvas, {
      releases: [],
      imageFormat: "jpeg",
      imageQuality: 90,
    });

    expect(mockTrackMosaicDownload).not.toHaveBeenCalled();
    expect(mockImageLoader).not.toHaveBeenCalled();
  });

  it("when getContext returns null, throws", async () => {
    const canvas = {
      getContext: () => null,
    } as unknown as HTMLCanvasElement;

    await expect(
      generateMosaicImage(canvas, {
        releases: [releaseFactory.build()],
        imageFormat: "jpeg",
        imageQuality: 90,
      }),
    ).rejects.toThrow("Failed to get canvas context");
  });

  it("when image URLs are missing or invalid, draws placeholders and reports failures", async () => {
    const { canvas, ctx } = buildCanvas();
    const releases = [
      releaseFactory.build({
        basic_information: basicInformationFactory.build({
          title: "No art",
          thumb: "",
          cover_image: "",
        }),
      }),
      releaseFactory.build({
        basic_information: basicInformationFactory.build({
          title: "Bad URL",
          thumb: "ftp://bad.example/a.jpg",
          cover_image: "",
        }),
      }),
    ];

    const onImageResult = jest.fn();
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

    await generateMosaicImage(canvas, {
      releases,
      imageFormat: "png",
      imageQuality: 80,
      onImageResult,
    });

    expect(mockTrackMosaicDownload).toHaveBeenCalledWith(2);
    expect(ctx.fillRect).toHaveBeenCalled();
    expect(onImageResult).toHaveBeenCalledWith({ successful: false });
    expect(warnSpy).toHaveBeenCalledWith(
      "Invalid image URL for Bad URL: ftp://bad.example/a.jpg",
    );
    warnSpy.mockRestore();
  });

  it("when the loader succeeds, draws tiles and completes download", async () => {
    const { canvas, ctx } = buildCanvas();
    const release = releaseFactory.build({
      basic_information: basicInformationFactory.build({
        thumb: "https://i.discogs.com/thumb.jpg",
        cover_image: "https://i.discogs.com/cover.jpg",
      }),
    });
    const onProgress = jest.fn();
    const onImageResult = jest.fn();

    await generateMosaicImage(canvas, {
      releases: [release],
      imageFormat: "jpeg",
      imageQuality: MOSAIC_CONSTANTS.DEFAULT_QUALITY,
      onProgress,
      onImageResult,
      fileNamePrefix: "My Crate",
    });

    expect(mockImageLoader).toHaveBeenCalled();
    expect(ctx.drawImage).toHaveBeenCalled();
    expect(onImageResult).toHaveBeenCalledWith({ successful: true });
    expect(onProgress).toHaveBeenCalledWith(100);
    expect(mockTrackMosaicError).not.toHaveBeenCalled();
  });

  it("when generation is aborted, rethrows without Sentry noise", async () => {
    const { canvas } = buildCanvas();
    const controller = new AbortController();
    controller.abort();

    await expect(
      generateMosaicImage(canvas, {
        releases: [releaseFactory.build()],
        imageFormat: "jpeg",
        imageQuality: 90,
        signal: controller.signal,
      }),
    ).rejects.toThrow("Generation cancelled");

    expect(mockReportMosaicFailureToSentry).not.toHaveBeenCalled();
  });
});
