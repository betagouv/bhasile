"use client";

import "chartist/styles.css";

import { barChart } from "chartist";
import { useEffect, useId, useMemo, useRef } from "react";

import { ChartAxisLabels } from "@/app/components/common/ChartAxisLabels";
import { getXAxisLabelsHeight, withCompactAxisY } from "@/app/utils/chart.util";
import { ChartAxes } from "@/components/ChartAxes";
import { useChartArea } from "@/hooks/useChartArea";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";
import {
  getGutterListeners,
  getNavigationGutter,
} from "@/utils/chart-gutter.util";

const AXIS_Y_OFFSET = 40;

export const StackedBarChart = ({
  data,
  colors,
  axisYLabel,
  navigation,
}: Props) => {
  const barChartRef = useRef<HTMLDivElement>(null);
  const { area, trackArea } = useChartArea();
  const gutter = getNavigationGutter(navigation);
  const labelsHeight = getXAxisLabelsHeight(data.labels);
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
        axisX: { showGrid: false, offset: labelsHeight },
        axisY: { offset: AXIS_Y_OFFSET },
        on: getGutterListeners(gutter, { onLayout: trackArea }),
      })
    );

    return () => chart.destroy();
  }, [data, trackArea, labelsHeight, gutter]);

  return (
    <div className={`${chartClass} w-full`}>
      <ChartAxisLabels startLabel={axisYLabel} />
      <div className="relative">
        <div
          ref={barChartRef}
          style={{
            width: "100%",
            height: 340,
            ...chartStyle,
          }}
        />
        {area && (
          <ChartAxes
            area={area}
            labelsHeight={labelsHeight}
            navigation={navigation}
          />
        )}
      </div>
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
  navigation?: PeriodNavigation;
};
