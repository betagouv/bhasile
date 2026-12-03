import { type Area, chart, type ChartConfig } from "chartist";
import { RefObject, useEffect } from "react";

import { useChartArea } from "./useChartArea";

export const useChartistBarLineChart = (
  containerRef: RefObject<HTMLDivElement | null>,
  config: ChartConfig
): Area | null => {
  const { area, trackArea } = useChartArea();

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const barLineChart = chart(containerRef.current, {
      ...config,
      on: { layout: trackArea },
    });

    return () => {
      barLineChart.destroy();
    };
  }, [containerRef, config, trackArea]);

  return area;
};
