"use client";

import "chartist/styles.css";

import {
  alphaNumerate,
  type Area,
  barChart,
  type BarChartData,
  type BarChartPresetOptions,
  type SceneNode,
} from "chartist";
import { CSSProperties, ReactNode, useEffect, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { withCompactAxisY } from "@/app/utils/chart.util";
import { useChartArea } from "@/hooks/useChartArea";
import { getBarPlacement } from "@/utils/bar-chart.util";

const defaultColors = [
  "var(--yellow-moutarde-850-200)",
  "var(--yellow-moutarde-main-679)",
  "var(--purple-glycine-850-200)",
  "var(--blue-cumulus-850-200)",
];

const CHART_HEIGHT = 340;

export default function BarChart({
  data,
  options,
  colors = defaultColors,
  axisYLabel,
  incompleteYears,
  renderLabel,
}: Props) {
  const chartRef = useRef<HTMLDivElement>(null);
  const { area, trackArea } = useChartArea();

  useEffect(() => {
    if (!chartRef.current) {
      return;
    }

    let stepWidth = 0;
    const labelsCount = data.labels?.length ?? 0;
    const seriesCount = data.series.length;

    const placeBar = (current: SceneNode) => {
      if (current.role !== "bar") {
        return;
      }
      const { offset, width } = getBarPlacement({
        seriesIndex: current.ctx.seriesIndex,
        seriesCount,
        stepWidth,
      });
      return current.attr({
        x1: current.ctx.x1 + offset,
        x2: current.ctx.x2 + offset,
        style: `stroke-width: ${width}px`,
      });
    };

    const chart = barChart(chartRef.current, data, {
      height: `${CHART_HEIGHT}px`,
      width: "100%",
      ...withCompactAxisY({
        ...options,
        axisX: {
          ...options?.axisX,
          showLabel: !renderLabel,
        },
      }),
      seriesBarDistance: 0,
      on: {
        layout: (layout) => {
          stepWidth = labelsCount > 0 ? layout.area.width / labelsCount : 0;
          trackArea(layout);
        },
        compose: placeBar,
      },
    });

    return () => chart.destroy();
  }, [data, options, renderLabel, trackArea]);

  return (
    <div className="w-full">
      <ChartAxisLabels startLabel={axisYLabel} />
      <div className="relative w-full" style={{ height: CHART_HEIGHT }}>
        {area && incompleteYears && (
          <div
            className="absolute inset-y-0 flex pointer-events-none"
            style={getAreaColumnsStyle(area)}
          >
            {data.labels?.map((_, index) => (
              <div
                key={`background-column-${index}`}
                className="flex-1"
                style={{
                  backgroundColor: incompleteYears[index]
                    ? "var(--color-background-default-grey-active)"
                    : "transparent",
                }}
              />
            ))}
          </div>
        )}
        <div
          ref={chartRef}
          className="absolute inset-0"
          style={getSeriesColorsStyle(colors)}
        />
      </div>
      {renderLabel && area && (
        <div className="flex mt-2" style={getAreaColumnsStyle(area)}>
          {data.labels?.map((label, index) => (
            <div
              key={`custom-label-${index}`}
              className="flex flex-1 items-center justify-center gap-1"
            >
              {renderLabel(String(label), index)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const getAreaColumnsStyle = (area: Area): CSSProperties => ({
  marginLeft: area.x1,
  width: area.width,
});

const getSeriesColorsStyle = (colors: string[]): CSSProperties =>
  Object.fromEntries(
    colors.map((color, seriesIndex) => [
      `--ct-series-${alphaNumerate(seriesIndex)}`,
      color,
    ])
  ) as CSSProperties;

type Props = {
  data: BarChartData;
  options: BarChartPresetOptions;
  colors?: string[];
  axisYLabel?: string;
  incompleteYears?: boolean[];
  renderLabel?: (label: string, index: number) => ReactNode;
};
