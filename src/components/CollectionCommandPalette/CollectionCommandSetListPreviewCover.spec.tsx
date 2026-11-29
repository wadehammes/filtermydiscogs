import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { CollectionCommandSetListPreviewCover } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewCover.component";
import { useRegisterPlaybackReleaseClick } from "src/context/playbackReleaseClick.context";
import { render, screen } from "test-utils";

const ReleaseClickRegistrar = ({
  onReleaseClick,
}: {
  onReleaseClick: (instanceId: string) => void;
}) => {
  useRegisterPlaybackReleaseClick(onReleaseClick);
  return null;
};

describe("CollectionCommandSetListPreviewCover", () => {
  const coverProps = {
    coverImageUrl: "https://example.com/cover.jpg",
    coverImageAlt: "Peak Hour",
    releaseTitle: "Peak Hour",
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("when instanceId is present, clicking cover opens the release via playback click handler", async () => {
    const user = userEvent.setup();
    const onReleaseClick = jest.fn();

    render(
      <>
        <ReleaseClickRegistrar onReleaseClick={onReleaseClick} />
        <CollectionCommandSetListPreviewCover
          {...coverProps}
          instanceId="inst-99"
        />
      </>,
    );

    await user.click(
      screen.getByRole("button", { name: "View Peak Hour release details" }),
    );

    expect(onReleaseClick).toHaveBeenCalledTimes(1);
    expect(onReleaseClick).toHaveBeenCalledWith("inst-99");
  });

  it("when instanceId is missing, cover is not a button", () => {
    render(<CollectionCommandSetListPreviewCover {...coverProps} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByTestId("fmdSetListPreviewCover")).toBeInTheDocument();
  });
});
