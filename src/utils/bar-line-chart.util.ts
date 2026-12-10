import {
  alphaNumerate,
  type Area,
  autoScaleAxis,
  type AxisDefinition,
  axisGrid,
  axisLabels,
  bar,
  cartesianAxes,
  type ChartConfig,
  line,
  stepAxis,
} from "chartist";
import type { CSSProperties } from "react";

import { getXAxisLabelsHeight } from "@/app/utils/chart.util";
import { formatCompactNumber } from "@/app/utils/number.util";

export const BAR_LINE_CHART_HEIGHT = 340;

const X_AXIS_ID = "x";
const BARS_AXIS_ID = "bars";
const LINE_AXIS_ID = "line";
const LINE_SERIES_NAME = "line";
const VALUE_MARGIN_RATIO = 0.1;

export const getBarLineChartConfig = ({
  labels,
  barsSeries,
  lineSeries,
  showXLabels = true,
  barsAxis,
  lineAxis,
  padding,
}: BarLineChartOptions): ChartConfig => {
  const barsSeriesNames = barsSeries.map((_, index) => `bars-${index}`);
  const lineAxisId = lineAxis ? LINE_AXIS_ID : BARS_AXIS_ID;

  return {
    data: {
      labels,
      series: [
        ...barsSeries.map((data, index) => ({
          name: barsSeriesNames[index],
          data,
        })),
        { name: LINE_SERIES_NAME, data: lineSeries },
      ],
    },
    axes: cartesianAxes([
      {
        id: X_AXIS_ID,
        side: "bottom",
        type: stepAxis(),
        ticks: labels,
        offset: getXAxisLabelsHeight(labels),
        showGrid: false,
        showLabel: showXLabels,
      },
      toValueAxis(BARS_AXIS_ID, "left", barsAxis),
      ...(lineAxis
        ? [toValueAxis(LINE_AXIS_ID, "right", { showGrid: false, ...lineAxis })]
        : []),
    ]),
    layers: [
      axisGrid({ axes: [BARS_AXIS_ID] }),
      bar({ series: barsSeriesNames, y: BARS_AXIS_ID, seriesBarDistance: 0 }),
      line({
        series: [LINE_SERIES_NAME],
        y: lineAxisId,
        align: "center",
        lineSmooth: false,
      }),
      axisLabels(),
    ],
    padding,
    width: "100%",
    height: BAR_LINE_CHART_HEIGHT,
  };
};

const toValueAxis = (
  id: string,
  side: "left" | "right",
  options: ValueAxisOptions = {}
): AxisDefinition => ({
  id,
  side,
  type: autoScaleAxis(),
  labelInterpolationFnc: (value: number | string) => formatCompactNumber(value),
  ...options,
});

export const getBarLineChartStyle = ({
  colors,
  barWidth,
  pointSize,
}: BarLineChartStyleOptions): CSSProperties =>
  ({
    "--ct-bar-width": `${barWidth}px`,
    "--ct-line-width": "2px",
    "--ct-point-size": `${pointSize}px`,
    ...Object.fromEntries(
      [...colors.bars, colors.line].map((color, seriesIndex) => [
        `--ct-series-${alphaNumerate(seriesIndex)}`,
        color,
      ])
    ),
  }) as CSSProperties;

export const getValueBoundsWithMargin = (
  values: number[]
): { low: number; high: number } => {
  const max = Math.max(...values, 0);
  const min = Math.min(...values, 0);
  const margin = (max - min) * VALUE_MARGIN_RATIO;
  return { low: min - margin, high: max + margin };
};

export const getZeroBasedBoundsWithMargin = (
  values: (number | null)[]
): { low: number; high: number } => {
  const definedValues = values.filter((value) => value !== null);
  return { low: 0, high: getValueBoundsWithMargin(definedValues).high };
};

export const getHoveredLabelIndex = (
  cursorX: number,
  area: Pick<Area, "x1" | "width">,
  labelsCount: number
): number | null => {
  const relativeX = cursorX - area.x1;
  if (labelsCount === 0 || relativeX < 0 || relativeX > area.width) {
    return null;
  }
  return Math.min(
    Math.floor((relativeX / area.width) * labelsCount),
    labelsCount - 1
  );
};

export type ValueAxisOptions = Partial<
  Pick<
    AxisDefinition,
    | "offset"
    | "low"
    | "high"
    | "showGrid"
    | "showLabel"
    | "onlyInteger"
    | "labelInterpolationFnc"
  >
>;

type BarLineChartOptions = {
  labels: string[];
  barsSeries: (number | null)[][];
  lineSeries: (number | null)[];
  showXLabels?: boolean;
  barsAxis?: ValueAxisOptions;
  lineAxis?: ValueAxisOptions;
  padding?: ChartConfig["padding"];
};

type BarLineChartStyleOptions = {
  colors: { bars: string[]; line: string };
  barWidth: number;
  pointSize: number;
};
