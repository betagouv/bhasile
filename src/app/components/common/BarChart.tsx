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
import { getXAxisLabelsHeight, withCompactAxisY } from "@/app/utils/chart.util";
import { ChartAxes } from "@/components/ChartAxes";
import { ChartCustomXLabels } from "@/components/ChartCustomXLabels";
import { useChartArea } from "@/hooks/useChartArea";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";
import { getBarPlacement } from "@/utils/bar-chart.util";
import {
  getGutterListeners,
  getNavigationGutter,
} from "@/utils/chart-gutter.util";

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
  navigation,
}: Props) {
  const chartRef = useRef<HTMLDivElement>(null);
  const { area, trackArea } = useChartArea();
  const gutter = getNavigationGutter(navigation);
  const labelsHeight =
    options?.axisX?.offset ?? getXAxisLabelsHeight(data.labels);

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
          offset: labelsHeight,
          ...options?.axisX,
          showLabel: !renderLabel,
        },
      }),
      seriesBarDistance: 0,
      on: getGutterListeners(gutter, {
        onLayout: (layout) => {
          stepWidth = labelsCount > 0 ? layout.area.width / labelsCount : 0;
          trackArea(layout);
        },
        compose: placeBar,
      }),
    });

    return () => chart.destroy();
  }, [data, options, renderLabel, trackArea, labelsHeight, gutter]);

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
        {area && (
          <>
            {renderLabel && (
              <ChartCustomXLabels
                area={area}
                labelsHeight={labelsHeight}
                labels={data.labels ?? []}
                renderLabel={renderLabel}
              />
            )}
            <ChartAxes
              area={area}
              labelsHeight={labelsHeight}
              navigation={navigation}
            />
          </>
        )}
      </div>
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
  navigation?: PeriodNavigation;
};
