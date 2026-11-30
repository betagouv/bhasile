import {
  barChart,
  type BarChartPresetOptions,
  lineChart,
  type LineChartPresetOptions,
  type SceneNode,
} from "chartist";
import { useEffect, useRef } from "react";

import { withCompactAxisY } from "@/app/utils/chart.util";

export const useBarLineChart = ({
  labels,
  barsSeries,
  lineSeries,
  colors,
  barOptions,
  lineOptions,
  pointStrokeWidth = 8,
}: UseBarLineChartArgs) => {
  const barChartRef = useRef<HTMLDivElement>(null);
  const lineChartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!barChartRef.current || !lineChartRef.current) {
      return;
    }

    let firstBarX = 0;
    let lineAreaX = 0;

    const styleBar = (current: SceneNode) => {
      if (current.role !== "bar") {
        return;
      }
      if (current.ctx.valueIndex === 0) {
        firstBarX = current.ctx.x1;
      }
      const barColor = colors.bars[current.ctx.seriesIndex] || "#000000";
      return current.attr({
        style: `stroke: ${barColor} !important; stroke-width: 25px;`,
      });
    };

    const alignLineOnBars = (current: SceneNode) => {
      if (current.role !== "line" && current.role !== "point") {
        return;
      }
      const strokeWidth =
        current.role === "line" ? "2px" : `${pointStrokeWidth}px`;
      return current.attr({
        style: `stroke: ${colors.line} !important; fill: ${current.role === "point" ? colors.line : "none"}; stroke-width: ${strokeWidth};`,
        transform: `translate(${firstBarX - lineAreaX}, 0)`,
      });
    };

    const bars = barChart(
      barChartRef.current,
      { labels, series: barsSeries },
      withCompactAxisY({ ...barOptions, on: { compose: styleBar } })
    );
    const line = lineChart(
      lineChartRef.current,
      { labels, series: [lineSeries] },
      withCompactAxisY({
        ...lineOptions,
        on: {
          layout: (layout) => {
            lineAreaX = layout.area.x1;
          },
          compose: alignLineOnBars,
        },
      })
    );

    return () => {
      bars.destroy();
      line.destroy();
    };
  }, [
    labels,
    barsSeries,
    lineSeries,
    colors,
    barOptions,
    lineOptions,
    pointStrokeWidth,
  ]);

  return { barChartRef, lineChartRef };
};

type UseBarLineChartArgs = {
  labels: string[];
  barsSeries: (number | null)[][];
  lineSeries: (number | null)[];
  colors: {
    bars: string[];
    line: string;
  };
  barOptions: BarChartPresetOptions;
  lineOptions: LineChartPresetOptions;
  pointStrokeWidth?: number;
};
