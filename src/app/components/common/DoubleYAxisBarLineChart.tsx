"use client";

import "chartist/styles.css";

import { useMemo, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { useChartistBarLineChart } from "@/hooks/useChartistBarLineChart";
import {
  BAR_LINE_CHART_HEIGHT,
  getBarLineChartConfig,
  getBarLineChartStyle,
} from "@/utils/bar-line-chart.util";

export const DoubleYAxisBarLineChart = ({
  data,
  colors,
  leftAxisLabel = "note",
  rightAxisLabel = "structures",
}: Props) => {
  const chartRef = useRef<HTMLDivElement>(null);

  const config = useMemo(
    () =>
      getBarLineChartConfig({
        labels: data.labels,
        barsSeries: data.barsSeries,
        lineSeries: data.lineSeries,
        barsAxis: { offset: Y_AXIS_OFFSET },
        lineAxis: { offset: Y_AXIS_OFFSET },
        padding: { left: 0, right: 0, top: 15, bottom: 20 },
      }),
    [data.labels, data.barsSeries, data.lineSeries]
  );

  useChartistBarLineChart(chartRef, config);

  return (
    <div className="w-full">
      <ChartAxisLabels startLabel={leftAxisLabel} endLabel={rightAxisLabel} />
      <div
        ref={chartRef}
        className="w-full"
        style={{
          height: BAR_LINE_CHART_HEIGHT,
          ...getBarLineChartStyle({ colors, barWidth: 25, pointSize: 8 }),
        }}
      />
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
};
