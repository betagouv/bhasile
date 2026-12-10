"use client";

import "chartist/styles.css";

import { ReactNode, useMemo, useRef, useState } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { getXAxisLabelsHeight } from "@/app/utils/chart.util";
import { ChartAxes } from "@/components/ChartAxes";
import { ChartCustomXLabels } from "@/components/ChartCustomXLabels";
import { useChartistBarLineChart } from "@/hooks/useChartistBarLineChart";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";
import {
  BAR_LINE_CHART_HEIGHT,
  getBarLineChartConfig,
  getBarLineChartStyle,
  getHoveredLabelIndex,
  getValueBoundsWithMargin,
} from "@/utils/bar-line-chart.util";
import { getNavigationGutter } from "@/utils/chart-gutter.util";

import { StackedBarChartTooltip } from "./StackedBarChartTooltip";

export const StackedBarLineChart = ({
  data,
  colors,
  axisYLabel,
  renderLabel,
  navigation,
}: Props) => {
  const chartRef = useRef<HTMLDivElement>(null);
  const [activeTooltip, setActiveTooltip] = useState<TooltipData | null>(null);

  const config = useMemo(
    () =>
      getBarLineChartConfig({
        labels: data.labels,
        barsSeries: data.barsSeries,
        lineSeries: data.lineSeries,
        showXLabels: !renderLabel,
        barsAxis: {
          offset: Y_AXIS_OFFSET,
          ...getValueBoundsWithMargin([
            ...data.barsSeries.flat(),
            ...data.lineSeries,
          ]),
        },
      }),
    [data.labels, data.barsSeries, data.lineSeries, renderLabel]
  );

  const area = useChartistBarLineChart(
    chartRef,
    config,
    getNavigationGutter(navigation)
  );
  const labelsHeight = getXAxisLabelsHeight(data.labels);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!area) {
      return;
    }
    const containerBounds = event.currentTarget.getBoundingClientRect();
    const cursorX = event.clientX - containerBounds.left;
    const hoveredIndex = getHoveredLabelIndex(
      cursorX,
      area,
      data.labels.length
    );

    if (hoveredIndex === null) {
      setActiveTooltip(null);
      return;
    }

    setActiveTooltip({
      yearLabel: data.labels[hoveredIndex],
      value: data.lineSeries[hoveredIndex],
      positionX: cursorX,
      positionY: event.clientY - containerBounds.top,
    });
  };

  return (
    <div className="w-full">
      <ChartAxisLabels startLabel={axisYLabel} />
      <div
        className="relative w-full"
        style={{ height: BAR_LINE_CHART_HEIGHT }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setActiveTooltip(null)}
      >
        {area && (
          <div
            className="absolute inset-y-0 flex pointer-events-none"
            style={{ left: area.x1, width: area.width }}
          >
            {data.labels.map((_, index) => (
              <div
                key={`background-column-${index}`}
                className="flex-1"
                style={{
                  backgroundColor: data.incompleteYears?.[index]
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
          style={getBarLineChartStyle({ colors, barWidth: 25, pointSize: 6 })}
        />
        {area && (
          <>
            {renderLabel && (
              <ChartCustomXLabels
                area={area}
                labelsHeight={labelsHeight}
                labels={data.labels}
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
        {activeTooltip && activeTooltip.value !== 0 && (
          <div
            className="absolute z-20 -translate-x-1/2"
            style={{
              left: activeTooltip.positionX,
              top: activeTooltip.positionY - TOOLTIP_OFFSET_Y,
            }}
          >
            <StackedBarChartTooltip
              yearLabel={activeTooltip.yearLabel}
              value={activeTooltip.value}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const Y_AXIS_OFFSET = 50;
const TOOLTIP_OFFSET_Y = 90;

type TooltipData = {
  yearLabel: string;
  value: number;
  positionX: number;
  positionY: number;
};

type Props = {
  data: {
    labels: string[];
    barsSeries: number[][];
    lineSeries: number[];
    incompleteYears?: boolean[];
  };
  colors: {
    bars: string[];
    line: string;
  };
  axisYLabel?: string;
  renderLabel?: (label: string, index: number) => ReactNode;
  navigation?: PeriodNavigation;
};
