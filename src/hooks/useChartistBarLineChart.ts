import { type Area, chart, type ChartConfig } from "chartist";
import { RefObject, useEffect } from "react";

import { getGutterListeners } from "@/utils/chart-gutter.util";

import { useChartArea } from "./useChartArea";

export const useChartistBarLineChart = (
  containerRef: RefObject<HTMLDivElement | null>,
  config: ChartConfig,
  gutter = 0
): Area | null => {
  const { area, trackArea } = useChartArea();

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const barLineChart = chart(containerRef.current, {
      ...config,
      on: getGutterListeners(gutter, { onLayout: trackArea }),
    });

    return () => {
      barLineChart.destroy();
    };
  }, [containerRef, config, trackArea, gutter]);

  return area;
};
