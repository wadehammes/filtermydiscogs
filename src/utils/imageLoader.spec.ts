import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";

const DISCOGS_COVER_URL = "https://i.discogs.com/example-cover.jpeg";

const loaderDefaults = {
  cellSize: 150,
  imageQuality: 80,
  imageFormat: "jpeg" as const,
};

type ImageLoaderModule = typeof import("src/utils/imageLoader");

const installImageConstructorMock = (mode: "load" | "error") => {
  let srcSetCount = 0;
  const OriginalImage = globalThis.Image;

  class MockImage {
    crossOrigin = "";
    onload: (() => void) | null = null;
    onerror: ((event: unknown) => void) | null = null;
    #src = "";

    set src(value: string) {
      this.#src = value;
      srcSetCount += 1;
      queueMicrotask(() => {
        if (mode === "load") {
          this.onload?.();
          return;
        }
        this.onerror?.(new Event("error"));
      });
    }

    get src(): string {
      return this.#src;
    }
  }

  globalThis.Image = MockImage as unknown as typeof Image;

  return {
    getSrcSetCount: () => srcSetCount,
    restore: () => {
      globalThis.Image = OriginalImage;
    },
  };
};

describe("imageLoader", () => {
  let imageLoader: ImageLoaderModule;
  let restoreImage: (() => void) | undefined;

  beforeEach(async () => {
    jest.resetModules();
    imageLoader = await import("src/utils/imageLoader");
    restoreImage?.();
    restoreImage = undefined;
  });

  afterEach(() => {
    restoreImage?.();
  });

  it("when queried, getCircuitBreakerStatus exposes circuit breaker fields", () => {
    expect(imageLoader.getCircuitBreakerStatus()).toEqual(
      expect.objectContaining({
        isOpen: expect.any(Boolean),
        failures: expect.any(Number),
        lastFailureTime: expect.any(Number),
      }),
    );
  });

  it("when the cache is empty, getCacheMemoryUsage reports zero", () => {
    expect(imageLoader.getCacheMemoryUsage()).toBe(0);
  });

  it("when the URL is not http or https, createOptimizedImageLoader rejects it", async () => {
    const load = imageLoader.createOptimizedImageLoader();

    await expect(
      load({
        url: "not-a-url",
        ...loaderDefaults,
      }),
    ).resolves.toEqual({
      success: false,
      error: "Invalid image URL",
    });
  });

  it("when the URL cannot be proxied, createOptimizedImageLoader fails after retries", async () => {
    const load = imageLoader.createOptimizedImageLoader();

    await expect(
      load({
        url: "https://example.com/cover.jpg",
        ...loaderDefaults,
        maxRetries: 0,
      }),
    ).resolves.toEqual({
      success: false,
      error: "Failed after 1 attempts: Invalid image URL",
      retryCount: 0,
    });
  });

  it("when a proxied image loads, createOptimizedImageLoader caches it for reuse", async () => {
    const { getSrcSetCount, restore } = installImageConstructorMock("load");
    restoreImage = restore;

    const load = imageLoader.createOptimizedImageLoader();
    const options = {
      url: DISCOGS_COVER_URL,
      ...loaderDefaults,
      maxRetries: 0,
    };

    const first = await load(options);
    const second = await load(options);

    expect(first.success).toBe(true);
    expect(first.image).toBeDefined();
    expect(second.success).toBe(true);
    expect(second.image).toBe(first.image);
    expect(getSrcSetCount()).toBe(1);
    expect(imageLoader.getCacheMemoryUsage()).toBeGreaterThan(0);
  });

  it("when load errors repeat, createOptimizedImageLoader opens the circuit breaker", async () => {
    const { restore } = installImageConstructorMock("error");
    restoreImage = restore;

    const load = imageLoader.createOptimizedImageLoader();
    const options = {
      url: DISCOGS_COVER_URL,
      ...loaderDefaults,
      maxRetries: 0,
      retryDelay: 0,
    };

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(load(options)).resolves.toMatchObject({ success: false });
    }

    expect(imageLoader.getCircuitBreakerStatus().failures).toBe(5);

    await expect(load(options)).resolves.toEqual({
      success: false,
      error: "Image loading temporarily disabled due to high failure rate",
    });
    expect(imageLoader.getCircuitBreakerStatus().isOpen).toBe(true);
  });
});
