"use client";

import "chartist/styles.css";

import {
  lineChart,
  type LineChartData,
  type LineChartPresetOptions,
  type SceneNode,
} from "chartist";
import { useEffect, useId, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { getXAxisLabelsHeight, withCompactAxisY } from "@/app/utils/chart.util";
import { ChartAxes } from "@/components/ChartAxes";
import { useChartArea } from "@/hooks/useChartArea";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";
import {
  getGutterListeners,
  getNavigationGutter,
} from "@/utils/chart-gutter.util";

export default function LineChart({
  data,
  options,
  height = 350,
  axisYLabel,
  navigation,
}: Props) {
  const chartRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const chartClass = `linechart-${id.replace(/:/g, "-")}`;
  const { area, trackArea } = useChartArea();
  const gutter = getNavigationGutter(navigation);
  const labelsHeight =
    options.axisX?.offset ?? getXAxisLabelsHeight(data.labels);

  useEffect(() => {
    if (!chartRef.current) {
      return;
    }

    let stepWidth = 0;
    const labelsCount = data.labels?.length ?? 0;

    const centerSeriesInSteps = (current: SceneNode) => {
      if (options.fullWidth || current.role !== "series") {
        return;
      }
      return current.attr({ transform: `translate(${stepWidth / 2} 0)` });
    };

    const chart = lineChart(
      chartRef.current,
      data,
      withCompactAxisY({
        ...options,
        axisX: { ...options.axisX, offset: labelsHeight },
        lineSmooth: false,
        on: getGutterListeners(gutter, {
          onLayout: (layout) => {
            stepWidth = labelsCount > 0 ? layout.area.width / labelsCount : 0;
            trackArea(layout);
          },
          compose: centerSeriesInSteps,
        }),
      })
    );

    return () => chart.destroy();
  }, [data, options, trackArea, labelsHeight, gutter]);

  return (
    <div className={`w-full ${chartClass}`}>
      <ChartAxisLabels startLabel={axisYLabel} />
      <div className="relative">
        <div ref={chartRef} style={{ height }} />
        {area && (
          <ChartAxes
            area={area}
            labelsHeight={labelsHeight}
            navigation={navigation}
          />
        )}
      </div>
      <style>
        {`
          .${chartClass} .ct-label.ct-horizontal.ct-end { justify-content: center; text-align: center; position: relative; ${options.fullWidth ? "transform: translateX(-50%);" : ""} }
          .${chartClass} .ct-label.ct-horizontal.ct-end::before { content: ""; position: absolute; top: -5px; left: 50%; height: 5px; border-left: 1px solid currentColor; }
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
  navigation?: PeriodNavigation;
};
