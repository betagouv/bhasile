import { PropsWithChildren, ReactNode } from "react";

import { useElementHeights } from "@/hooks/useElementHeights";
import {
  CalloutPlacement,
  CalloutSide,
  computeCalloutLayout,
} from "@/utils/pie-chart.util";

import { CalloutLine } from "./CalloutLine";

const LABEL_OFFSET_X = 24;
const LABEL_TEXT_INDENT = 6;
const LABEL_GAP = 8;
const FIRST_LINE_CENTER = 12;

export const PieChartCallouts = ({
  values,
  labels,
  size,
  donutWidth,
  calloutWidth,
  placement = "right",
  children,
}: Props) => {
  const { heights, registerElement } = useElementHeights(labels.length);
  const labelX = size + LABEL_OFFSET_X;
  const layout = computeCalloutLayout({
    values,
    size,
    donutWidth,
    labelHeights: heights,
    labelX,
    labelGap: LABEL_GAP,
    firstLineCenter: FIRST_LINE_CENTER,
    placement,
  });
  const chartLeft = placement === "sides" ? LABEL_OFFSET_X + calloutWidth : 0;
  const width = chartLeft + labelX + calloutWidth;
  const getLabelLeft = (side: CalloutSide) =>
    side === "right"
      ? chartLeft + labelX + LABEL_TEXT_INDENT
      : chartLeft - LABEL_OFFSET_X - calloutWidth;

  return (
    <div className="relative" style={{ width, height: layout.height }}>
      <div className="absolute top-0" style={{ left: chartLeft }}>
        {children}
      </div>
      <svg
        className="absolute inset-0 pointer-events-none overflow-visible"
        width={width}
        height={layout.height}
        aria-hidden="true"
      >
        <g transform={`translate(${chartLeft} 0)`}>
          {layout.items.map(({ line }, index) =>
            line ? <CalloutLine key={index} line={line} /> : null
          )}
        </g>
      </svg>
      {labels.map((label, index) => {
        const side = layout.items[index]?.side ?? "right";
        return (
          <div
            key={index}
            ref={registerElement(index)}
            className={side === "left" ? "absolute text-right" : "absolute"}
            style={{
              left: getLabelLeft(side),
              top: layout.items[index]?.top ?? 0,
              width: calloutWidth - LABEL_TEXT_INDENT,
            }}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
};

type Props = PropsWithChildren<{
  values: number[];
  labels: ReactNode[];
  size: number;
  donutWidth?: number;
  calloutWidth: number;
  placement?: CalloutPlacement;
}>;
