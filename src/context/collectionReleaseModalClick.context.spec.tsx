import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { render, renderHook, screen } from "test-utils";
import {
  CollectionReleaseModalClickProvider,
  useCollectionReleaseOpenHandler,
  useRegisterCollectionReleaseModalClick,
} from "./collectionReleaseModalClick.context";

const providerWrapper = ({ children }: { children: ReactNode }) => (
  <CollectionReleaseModalClickProvider>
    {children}
  </CollectionReleaseModalClickProvider>
);

const ModalLayerRegistration = ({
  onReleaseClick,
}: {
  onReleaseClick: (instanceId: string) => void;
}) => {
  useRegisterCollectionReleaseModalClick(onReleaseClick);
  return null;
};

const OpenReleaseButton = ({ instanceId }: { instanceId: string }) => {
  const openRelease = useCollectionReleaseOpenHandler();

  return (
    <button type="button" onClick={() => openRelease(instanceId)}>
      Open release
    </button>
  );
};

const clickBridge = (
  instanceId: string,
  onReleaseClick?: (instanceId: string) => void,
) => (
  <CollectionReleaseModalClickProvider>
    {onReleaseClick ? (
      <ModalLayerRegistration onReleaseClick={onReleaseClick} />
    ) : null}
    <OpenReleaseButton instanceId={instanceId} />
  </CollectionReleaseModalClickProvider>
);

const renderClickBridge = (
  instanceId: string,
  onReleaseClick?: (instanceId: string) => void,
) => render(clickBridge(instanceId, onReleaseClick));

const openRelease = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Open release" }));
};

describe("CollectionReleaseModalClickProvider", () => {
  let instanceId = "";

  beforeEach(() => {
    instanceId = String(releaseFactory.build().instance_id);
  });

  it("when a collection card opens a release, the registered modal layer receives that instance id", async () => {
    const onReleaseClick = jest.fn<(instanceId: string) => void>();

    renderClickBridge(instanceId, onReleaseClick);
    await openRelease();

    expect(onReleaseClick).toHaveBeenCalledTimes(1);
    expect(onReleaseClick).toHaveBeenCalledWith(instanceId);
  });

  it("when the modal layer registers after the grid, only later opens reach it", async () => {
    const onReleaseClick = jest.fn<(instanceId: string) => void>();
    const { rerender } = renderClickBridge(instanceId);

    await openRelease();
    expect(onReleaseClick).not.toHaveBeenCalled();

    rerender(clickBridge(instanceId, onReleaseClick));
    await openRelease();

    expect(onReleaseClick).toHaveBeenCalledTimes(1);
    expect(onReleaseClick).toHaveBeenCalledWith(instanceId);
  });

  it("when the modal layer replaces its handler, the next open uses the latest handler", async () => {
    const firstHandler = jest.fn<(instanceId: string) => void>();
    const nextHandler = jest.fn<(instanceId: string) => void>();
    const { rerender } = renderClickBridge(instanceId, firstHandler);

    await openRelease();
    rerender(clickBridge(instanceId, nextHandler));
    await openRelease();

    expect(firstHandler).toHaveBeenCalledTimes(1);
    expect(firstHandler).toHaveBeenCalledWith(instanceId);
    expect(nextHandler).toHaveBeenCalledTimes(1);
    expect(nextHandler).toHaveBeenCalledWith(instanceId);
  });

  it("when the modal layer unmounts, a later open does not call the removed handler", async () => {
    const onReleaseClick = jest.fn<(instanceId: string) => void>();
    const { rerender } = renderClickBridge(instanceId, onReleaseClick);

    await openRelease();
    rerender(clickBridge(instanceId));
    await openRelease();

    expect(onReleaseClick).toHaveBeenCalledTimes(1);
  });

  it("when the collection grid rerenders, the open handler stays the same function", () => {
    const { result, rerender } = renderHook(
      () => useCollectionReleaseOpenHandler(),
      { wrapper: providerWrapper },
    );
    const firstOpenHandler = result.current;

    rerender();

    expect(result.current).toBe(firstOpenHandler);
  });

  it("when useCollectionReleaseOpenHandler runs outside the provider, it throws", () => {
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => {
      renderHook(() => useCollectionReleaseOpenHandler());
    }).toThrow(
      "useCollectionReleaseOpenHandler must be used within CollectionReleaseModalClickProvider",
    );

    consoleSpy.mockRestore();
  });

  it("when useRegisterCollectionReleaseModalClick runs outside the provider, it throws", () => {
    const consoleSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    expect(() => {
      renderHook(() =>
        useRegisterCollectionReleaseModalClick(
          jest.fn<(instanceId: string) => void>(),
        ),
      );
    }).toThrow(
      "useRegisterCollectionReleaseModalClick must be used within CollectionReleaseModalClickProvider",
    );

    consoleSpy.mockRestore();
  });
});
