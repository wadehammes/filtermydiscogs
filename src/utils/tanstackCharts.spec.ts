import { describe, expect, it } from "@jest/globals";
import type { ChartPoint, DomChartDefinition } from "@tanstack/charts";

type ChartDefinitionUnderTest = {
  chart?: (size: { width: number; height: number }) => { marks: unknown[] };
  tooltip?: Record<string, unknown>;
  marks?: unknown[];
  margin?: { left?: number };
};

const asChartDef = (definition: DomChartDefinition): ChartDefinitionUnderTest =>
  definition as unknown as ChartDefinitionUnderTest;

const distributionRow = (label: string, count: number) => ({
  label,
  value: count,
  count,
});

import type { GrowthDataPoint } from "src/types/dashboard.types";
import type { DualSeriesPoint } from "src/utils/tagGrowthTracker";
import {
  createAdminGrowthAreaChartDefinition,
  createCollectionGrowthAreaChartDefinition,
  createDailyCountAreaChartDefinition,
  createDistributionPieChartDefinition,
  createDualSeriesAreaChartDefinition,
  createHorizontalBarChartDefinition,
  createVerticalBarChartDefinition,
  formatChartDay,
  formatMonthYear,
  getPieLegendPercent,
  HORIZONTAL_BAR_ASSUMED_WIDTH,
  isGrowthTooltipContent,
  type PieDatum,
  withBarColors,
} from "src/utils/tanstackCharts";

const growthFixture: GrowthDataPoint[] = [
  { date: "2024-01", count: 2, cumulative: 2 },
  { date: "2024-02", count: 3, cumulative: 5 },
  { date: "2024-03", count: 1, cumulative: 6 },
  { date: "2024-04", count: 4, cumulative: 10 },
  { date: "2024-05", count: 2, cumulative: 12 },
  { date: "2024-06", count: 5, cumulative: 17 },
];

const dualSeriesFixture: DualSeriesPoint[] = [
  {
    date: "2024-01",
    primaryValue: 2,
    secondaryValue: 5,
  },
  {
    date: "2024-02",
    primaryValue: 4,
    secondaryValue: 8,
  },
];

const barColors = ["#111111", "#222222", "#333333"];

describe("tanstackCharts", () => {
  it("formats month-year and chart days for valid and fallback input", () => {
    expect(formatMonthYear("2024-03")).toMatch(/Mar.*2024/);
    expect(formatMonthYear("not-a-date")).toMatch(/not-a-date|Invalid Date/);
    expect(formatChartDay("2024-06-15")).toMatch(/Jun/);
    expect(formatChartDay("bad")).toBe("bad");
  });

  it("detects growth tooltip content shape", () => {
    expect(
      isGrowthTooltipContent({
        title: "Jan 2024",
        rows: [{ label: "", value: "12 total records" }],
      }),
    ).toBe(true);
    expect(isGrowthTooltipContent({ title: "x", rows: [] })).toBe(false);
    expect(isGrowthTooltipContent(null)).toBe(false);
  });

  it("assigns bar colors and pie legend percents", () => {
    const bars = withBarColors(
      [distributionRow("A", 1), distributionRow("B", 2)],
      barColors,
    );
    expect(bars[0]?.fill).toBe(barColors[0]);
    expect(bars[1]?.fill).toBe(barColors[1]);

    const pie: PieDatum[] = [
      { label: "X", count: 25 },
      { label: "Y", count: 75, percentage: 99 },
    ];
    expect(getPieLegendPercent(pie, pie[0]!)).toBe("25.0");
    expect(getPieLegendPercent(pie, pie[1]!)).toBe("99");
  });

  it("builds collection growth area chart with tooltip content", () => {
    const definition = asChartDef(
      createCollectionGrowthAreaChartDefinition(growthFixture, {
        color: "#abc",
        formatX: formatMonthYear,
      }),
    );
    const chart = definition.chart?.({ width: 640, height: 280 });
    expect(chart?.marks.length).toBeGreaterThan(0);

    const allTicks = asChartDef(
      createCollectionGrowthAreaChartDefinition(growthFixture, {
        color: "#abc",
        formatX: formatMonthYear,
        xTickStrategy: "all",
      }),
    ).chart?.({ width: 1200, height: 280 });
    expect(allTicks?.marks.length).toBeGreaterThan(0);

    const tooltip = definition.tooltip;
    expect(tooltip).toBeDefined();
    if (!(tooltip && "content" in tooltip)) {
      throw new Error("Expected growth tooltip content");
    }

    const content = tooltip.content as (
      points: ChartPoint<GrowthDataPoint>[],
    ) => { title: string; rows: Array<{ label: string; value: string }> };
    const empty = content([]);
    expect(empty).toEqual({ rows: [] });

    const growthPoint = growthFixture[1];
    if (!growthPoint) {
      throw new Error("Expected growth fixture point");
    }

    const point = {
      datum: growthPoint,
      xValue: growthPoint.date,
      yValue: growthPoint.cumulative,
    } as ChartPoint<GrowthDataPoint>;
    const formatted = content([point]);
    expect(formatted).toEqual({
      title: expect.stringMatching(/Feb/),
      rows: [{ label: "", value: "5 total records" }],
    });
  });

  it("builds dual-series area charts for count and percent modes", () => {
    const countDef = asChartDef(
      createDualSeriesAreaChartDefinition(dualSeriesFixture, {
        primaryColor: "#111",
        secondaryColor: "#222",
        primaryLabel: "Primary",
        secondaryLabel: "Secondary",
        formatX: formatMonthYear,
        valueFormat: "count",
      }),
    );
    expect(countDef.chart?.({ width: 480, height: 200 }).marks.length).toBe(4);

    const percentDef = asChartDef(
      createDualSeriesAreaChartDefinition(dualSeriesFixture, {
        primaryColor: "#111",
        secondaryColor: "#222",
        primaryLabel: "Share",
        secondaryLabel: "Genre",
        formatX: formatMonthYear,
        valueFormat: "percent",
      }),
    );
    const percentTooltip = percentDef.tooltip;
    if (!(percentTooltip && "formatGroup" in percentTooltip)) {
      throw new Error("Expected dual-series tooltip");
    }
    const formatGroup = percentTooltip.formatGroup as (
      points: ChartPoint<DualSeriesPoint>[],
    ) => string;
    const dualPoint = dualSeriesFixture[0];
    if (!dualPoint) {
      throw new Error("Expected dual-series fixture point");
    }
    const groupLabel = formatGroup([
      {
        datum: dualPoint,
        xValue: dualPoint.date,
        yValue: dualPoint.primaryValue,
      } as ChartPoint<DualSeriesPoint>,
    ]);
    expect(groupLabel).toContain("Share:");
    expect(groupLabel).toContain("% of adds");
  });

  it("builds daily and admin growth charts with format tooltips", () => {
    const daily = asChartDef(
      createDailyCountAreaChartDefinition(
        [
          { date: "2024-01-01", count: 3 },
          { date: "2024-01-02", count: 1 },
        ],
        {
          color: "#0af",
          formatX: formatChartDay,
          tooltipValueLabel: "signups",
        },
      ),
    );
    const dailyTooltip = daily.tooltip;
    if (!(dailyTooltip && "format" in dailyTooltip)) {
      throw new Error("Expected daily tooltip");
    }
    const dailyFormat = dailyTooltip.format as (point: ChartPoint) => string;
    expect(
      dailyFormat({
        xValue: "2024-01-01",
        yValue: 3,
        datum: { date: "2024-01-01", count: 3 },
      } as ChartPoint),
    ).toContain("signups");

    const admin = asChartDef(
      createAdminGrowthAreaChartDefinition([{ month: "2024-01", count: 9 }], {
        color: "#f0a",
        formatX: formatMonthYear,
      }),
    );
    const adminTooltip = admin.tooltip;
    if (!(adminTooltip && "format" in adminTooltip)) {
      throw new Error("Expected admin tooltip");
    }
    const adminFormat = adminTooltip.format as (point: ChartPoint) => string;
    expect(
      adminFormat({ xValue: "2024-01", yValue: 9 } as ChartPoint),
    ).toContain("9");
  });

  it("builds vertical and horizontal bar charts with truncated labels", () => {
    const data = withBarColors(
      [
        distributionRow("Short", 4),
        distributionRow(
          "Very long category label that should truncate on narrow axes",
          9,
        ),
      ],
      barColors,
    );

    const vertical = asChartDef(
      createVerticalBarChartDefinition({
        data,
        rotateXLabels: true,
      }),
    );
    const verticalTooltip = vertical.tooltip;
    if (!(verticalTooltip && "format" in verticalTooltip)) {
      throw new Error("Expected vertical bar tooltip");
    }
    const verticalFormat = verticalTooltip.format as (point: {
      datum: (typeof data)[number];
    }) => string;
    expect(verticalFormat({ datum: data[0]! })).toBe("Short: 4");

    const horizontal = asChartDef(
      createHorizontalBarChartDefinition({
        data,
        assumedWidth: HORIZONTAL_BAR_ASSUMED_WIDTH.compact,
      }),
    );
    expect(horizontal.marks?.length).toBeGreaterThan(0);
    expect(horizontal.margin?.left).toBeGreaterThan(0);
  });

  it("builds distribution pie chart tooltips from slice data", () => {
    const pieData: PieDatum[] = [
      { label: "Vinyl", count: 30 },
      { label: "CD", count: 70 },
    ];
    const pie = asChartDef(
      createDistributionPieChartDefinition({
        data: pieData,
        colors: barColors,
      }),
    );
    const pieTooltip = pie.tooltip;
    if (!(pieTooltip && "format" in pieTooltip)) {
      throw new Error("Expected pie tooltip");
    }
    const slice = {
      data: pieData[0]!,
      startAngle: 0,
      endAngle: 1,
      padAngle: 0,
      value: 30,
    };
    const pieFormat = pieTooltip.format as (point: {
      datum: typeof slice;
    }) => string;
    expect(pieFormat({ datum: slice })).toContain("Vinyl");
    expect(pieFormat({ datum: slice })).toContain("30.0%");
  });
});
