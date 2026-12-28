import { useTheme } from "src/context/theme.context";
import type { PaletteTheme } from "src/types/userPreferences.types";

export const CHART_COLOR_COUNT = 13;

const CHART_COLOR_VARIABLES = Array.from(
  { length: CHART_COLOR_COUNT },
  (_, index) => `--chart-${index + 1}`,
);

const CHART_COLORS_SSR_FALLBACK = [
  "#5e5365",
  "#f05278",
  "#54bd83",
  "#f37231",
  "#d4af37",
  "#7153a2",
  "#a1ce53",
  "#61ccf0",
  "#f68933",
  "#c9a227",
  "#908795",
  "#e1e1e1",
  "#fce3e9",
] as const;

const readChartColorsForTheme = (_resolvedTheme: PaletteTheme): string[] => {
  if (typeof document === "undefined") {
    return [...CHART_COLORS_SSR_FALLBACK];
  }

  const styles = getComputedStyle(document.documentElement);
  const colors = CHART_COLOR_VARIABLES.map((variable) =>
    styles.getPropertyValue(variable).trim(),
  );

  if (colors.some((color) => color.length === 0)) {
    return [...CHART_COLORS_SSR_FALLBACK];
  }

  return colors;
};

export const getChartColor = (colors: string[], index: number): string => {
  return (
    colors[index % colors.length] ??
    colors[0] ??
    CHART_COLORS_SSR_FALLBACK[0] ??
    ""
  );
};

export const useChartColors = () => {
  const { resolvedTheme } = useTheme();

  return readChartColorsForTheme(resolvedTheme);
};
