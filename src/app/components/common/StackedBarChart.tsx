"use client";

import "chartist/styles.css";

import { barChart } from "chartist";
import { useEffect, useId, useMemo, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { withCompactAxisY } from "@/app/utils/chart.util";

const AXIS_Y_OFFSET = 40;

export const StackedBarChart = ({ data, colors, axisYLabel }: Props) => {
  const barChartRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const chartClass = `stacked-bar-${id.replace(/:/g, "-")}`;

  const chartStyle = useMemo(
    () =>
      ({
        "--ct-bar-width": "30px",
        ...Object.fromEntries(
          colors.map((color, index) => [
            `--ct-series-${String.fromCharCode(97 + index)}`,
            color,
          ])
        ),
      }) as React.CSSProperties,
    [colors]
  );

  useEffect(() => {
    if (!barChartRef.current) {
      return;
    }

    const chart = barChart(
      barChartRef.current,
      { labels: data.labels, series: data.series },
      withCompactAxisY({
        height: "340px",
        width: "100%",
        stackBars: true,
        axisX: { showGrid: false },
        axisY: { offset: AXIS_Y_OFFSET },
      })
    );

    return () => chart.destroy();
  }, [data]);

  return (
    <div className={`${chartClass} w-full`}>
      <ChartAxisLabels startLabel={axisYLabel} />
      <div
        ref={barChartRef}
        style={{
          width: "100%",
          height: 340,
          ...chartStyle,
        }}
      />
    </div>
  );
};

type Props = {
  data: {
    labels: string[];
    series: number[][];
  };
  colors: string[];
  axisYLabel?: string;
};
