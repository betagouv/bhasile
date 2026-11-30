"use client";

import "chartist/styles.css";

import type { BarChartPresetOptions, LineChartPresetOptions } from "chartist";
import { useId, useMemo } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { useBarLineChart } from "@/app/hooks/useBarLineChart";

type ChartData = {
  labels: string[];
  barsSeries: (number | null)[][];
  lineSeries: (number | null)[];
};

type ChartColors = {
  bars: string[];
  line: string;
};

type Props = {
  data: ChartData;
  colors: ChartColors;
  leftAxisLabel?: string;
  rightAxisLabel?: string;
};

export const DoubleYAxisBarLineChart = ({
  data,
  colors,
  leftAxisLabel = "note",
  rightAxisLabel = "structures",
}: Props) => {
  const id = useId();
  const chartClass = `double-y-axis-bar-line-${id.replace(/:/g, "-")}`;

  const barOptions = useMemo<BarChartPresetOptions>(() => {
    const yAxisOffset = 50;
    return {
      height: "340px",
      width: "100%",
      stackBars: false,
      axisX: { showGrid: false },
      axisY: {
        position: "start",
        offset: yAxisOffset,
        showGrid: true,
      },
      chartPadding: { left: 0, right: yAxisOffset, top: 15, bottom: 20 },
      seriesBarDistance: 0,
    };
  }, []);

  const lineOptions = useMemo<LineChartPresetOptions>(() => {
    const yAxisOffset = 50;
    return {
      height: "340px",
      width: "100%",
      fullWidth: false,
      lineSmooth: false,
      showGridBackground: false,
      axisX: { showGrid: false, showLabel: false },
      axisY: {
        position: "end",
        offset: yAxisOffset,
        showGrid: false,
      },
      chartPadding: { left: yAxisOffset, right: 0, top: 15, bottom: 20 },
    };
  }, []);

  const { barChartRef, lineChartRef } = useBarLineChart({
    labels: data.labels,
    barsSeries: data.barsSeries,
    lineSeries: data.lineSeries,
    colors,
    barOptions,
    lineOptions,
    pointStrokeWidth: 8,
  });

  return (
    <div className={`${chartClass} w-full`}>
      <ChartAxisLabels startLabel={leftAxisLabel} endLabel={rightAxisLabel} />
      <div style={{ position: "relative", height: 340 }} className="w-full">
        <div
          ref={barChartRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
          }}
        />
        <div
          ref={lineChartRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            zIndex: 10,
            pointerEvents: "none",
          }}
        />
      </div>
    </div>
  );
};
