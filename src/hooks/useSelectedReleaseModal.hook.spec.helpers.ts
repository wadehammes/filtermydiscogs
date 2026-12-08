import { useSearchParams } from "next/navigation";

export const applyUrl = (url: string) => {
  const mockUseSearchParams = jest.mocked(useSearchParams);
  const queryIndex = url.indexOf("?");

  mockUseSearchParams.mockReturnValue(
    (queryIndex >= 0
      ? new URLSearchParams(url.slice(queryIndex + 1))
      : new URLSearchParams()) as ReturnType<typeof useSearchParams>,
  );
};
