import type { Area } from "chartist";
import { ReactElement, ReactNode } from "react";

import { getXAxisLabelsBandStyle } from "@/app/utils/chart.util";

export const ChartCustomXLabels = ({
  area,
  labelsHeight,
  labels,
  renderLabel,
}: Props): ReactElement => (
  <div
    className="absolute flex"
    style={getXAxisLabelsBandStyle(area, labelsHeight)}
  >
    {labels.map((label, index) => (
      <div
        key={`custom-label-${index}`}
        className="flex flex-1 items-center justify-center gap-1"
      >
        {renderLabel(String(label), index)}
      </div>
    ))}
  </div>
);

type Props = {
  area: Area;
  labelsHeight: number;
  labels: readonly unknown[];
  renderLabel: (label: string, index: number) => ReactNode;
};
