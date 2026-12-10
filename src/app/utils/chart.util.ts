import type { BarChartPresetOptions, LineChartPresetOptions } from "chartist";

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
