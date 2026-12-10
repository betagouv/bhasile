import type {
  Area,
  BarChartPresetOptions,
  LineChartPresetOptions,
} from "chartist";
import type { CSSProperties } from "react";

import { formatCompactNumber } from "./number.util";

export const withCompactAxisY = <
  Options extends BarChartPresetOptions | LineChartPresetOptions,
>(
  options: Options
): Options => ({
  ...options,
  axisY: {
    ...options.axisY,
    labelInterpolationFnc:
      options.axisY?.labelInterpolationFnc ??
      ((value: number | string) => formatCompactNumber(value)),
  },
});

export const getXAxisLabelsHeight = (
  labels: readonly unknown[] = []
): number =>
  labels.some((label) => String(label).includes("\n"))
    ? MULTILINE_X_AXIS_LABELS_HEIGHT
    : X_AXIS_LABELS_HEIGHT;

export const getXAxisLabelsBandStyle = (
  area: Area,
  labelsHeight: number
): CSSProperties => ({
  left: area.x1,
  width: area.width,
  top: area.y1,
  height: labelsHeight,
});

const X_AXIS_LABELS_HEIGHT = 30;
const MULTILINE_X_AXIS_LABELS_HEIGHT = 45;
