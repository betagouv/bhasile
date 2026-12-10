"use client";

import "chartist/styles.css";

import { useMemo, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { getXAxisLabelsHeight } from "@/app/utils/chart.util";
import { ChartAxes } from "@/components/ChartAxes";
import { useChartistBarLineChart } from "@/hooks/useChartistBarLineChart";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";
import {
  BAR_LINE_CHART_HEIGHT,
  getBarLineChartConfig,
  getBarLineChartStyle,
  getZeroBasedBoundsWithMargin,
  type ValueAxisOptions,
} from "@/utils/bar-line-chart.util";
import { getNavigationGutter } from "@/utils/chart-gutter.util";

export const DoubleYAxisBarLineChart = ({
  data,
  colors,
  leftAxisLabel = "note",
  rightAxisLabel = "structures",
  barsAxis,
  lineAxis,
  navigation,
}: Props) => {
  const chartRef = useRef<HTMLDivElement>(null);

  const config = useMemo(
    () =>
      getBarLineChartConfig({
        labels: data.labels,
        barsSeries: data.barsSeries,
        lineSeries: data.lineSeries,
        barsAxis: {
          offset: Y_AXIS_OFFSET,
          ...getZeroBasedBoundsWithMargin(data.barsSeries.flat()),
          ...barsAxis,
        },
        lineAxis: {
          offset: Y_AXIS_OFFSET,
          ...getZeroBasedBoundsWithMargin(data.lineSeries),
          ...lineAxis,
        },
        padding: { left: 0, right: 0, top: 15, bottom: 20 },
      }),
    [data.labels, data.barsSeries, data.lineSeries, barsAxis, lineAxis]
  );

  const area = useChartistBarLineChart(
    chartRef,
    config,
    getNavigationGutter(navigation)
  );

  return (
    <div className="w-full">
      <ChartAxisLabels startLabel={leftAxisLabel} endLabel={rightAxisLabel} />
      <div className="relative">
        <div
          ref={chartRef}
          className="w-full"
          style={{
            height: BAR_LINE_CHART_HEIGHT,
            ...getBarLineChartStyle({ colors, barWidth: 25, pointSize: 8 }),
          }}
        />
        {area && (
          <ChartAxes
            area={area}
            labelsHeight={getXAxisLabelsHeight(data.labels)}
            navigation={navigation}
            hasEndAxis
          />
        )}
      </div>
    </div>
  );
};

const Y_AXIS_OFFSET = 50;

type Props = {
  data: {
    labels: string[];
    barsSeries: (number | null)[][];
    lineSeries: (number | null)[];
  };
  colors: {
    bars: string[];
    line: string;
  };
  leftAxisLabel?: string;
  rightAxisLabel?: string;
  barsAxis?: ValueAxisOptions;
  lineAxis?: ValueAxisOptions;
  navigation?: PeriodNavigation;
};
