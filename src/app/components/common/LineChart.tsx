"use client";

import "chartist/styles.css";

import {
  lineChart,
  type LineChartData,
  type LineChartPresetOptions,
} from "chartist";
import { useEffect, useId, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { withCompactAxisY } from "@/app/utils/chart.util";

export default function LineChart({
  data,
  options,
  height = 350,
  axisYLabel,
}: Props) {
  const chartRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const chartClass = `linechart-${id.replace(/:/g, "-")}`;

  useEffect(() => {
    if (!chartRef.current) {
      return;
    }

    const chart = lineChart(
      chartRef.current,
      data,
      withCompactAxisY({ ...options, lineSmooth: false })
    );

    return () => chart.destroy();
  }, [data, options]);

  return (
    <div className={`w-full ${chartClass}`}>
      <ChartAxisLabels startLabel={axisYLabel} />
      <div ref={chartRef} style={{ height }} />
      <style>
        {`
          .${chartClass} .ct-label.ct-horizontal.ct-end { justify-content: center; text-align: center; white-space: pre-line; transform: translateX(-50%); position: relative; }
          .${chartClass} .ct-label.ct-horizontal.ct-end::before { content: ""; position: absolute; top: -5px; left: 50%; height: 5px; border-left: 1px solid var(--border-default-grey); }
          .${chartClass} .ct-series-a .ct-point { stroke: var(--blue-france-sun-113-625) !important; }
          .${chartClass} .ct-series-a .ct-line { stroke: var(--blue-france-sun-113-625) !important; }
          .${chartClass} .ct-series-a .ct-line { stroke-width: 2px !important; }
          .${chartClass} .ct-series-b .ct-point { display: none !important; }
          .${chartClass} .ct-series-b .ct-line { stroke: var(--blue-france-main-525) !important; }
          .${chartClass} .ct-series-b .ct-line { stroke-width: 2px !important; }
          .${chartClass} .ct-series-b .ct-line { stroke-dasharray: 10,10 !important; }
          .${chartClass} .ct-series-c .ct-point { display: none !important; }
          .${chartClass} .ct-series-c .ct-line { stroke: var(--green-archipel-main-557) !important; }
          .${chartClass} .ct-series-c .ct-line { stroke-width: 2px !important; }
          .${chartClass} .ct-series-c .ct-line { stroke-dasharray: 5,5 !important; }
          .${chartClass} .ct-series-d .ct-point { display: none !important; }
          .${chartClass} .ct-series-d .ct-line { stroke: var(--purple-glycine-main-494) !important; }
          .${chartClass} .ct-series-d .ct-line { stroke-width: 2px !important; }
          .${chartClass} .ct-series-d .ct-line { stroke-dasharray: 1,5 !important; }
          .${chartClass} .ct-series-d .ct-line { stroke-linecap: round !important; }
        `}
      </style>
    </div>
  );
}

type Props = {
  data: LineChartData;
  options: LineChartPresetOptions;
  height?: number;
  axisYLabel?: string;
};
