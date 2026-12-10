import type { Area } from "chartist";
import { ReactElement } from "react";

import { cn } from "@/app/utils/classname.util";
import { ChartPeriodNavigation } from "@/components/ChartPeriodNavigation";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";
import { getNavigationGutter, outsetArea } from "@/utils/chart-gutter.util";

export const ChartAxes = ({
  area,
  labelsHeight,
  navigation,
  hasEndAxis = false,
}: Props): ReactElement => {
  const axesArea = outsetArea(area, getNavigationGutter(navigation));

  return (
    <>
      <div
        className={cn(
          "absolute pointer-events-none border-l border-b border-default-grey",
          hasEndAxis && "border-r"
        )}
        style={{
          left: axesArea.x1,
          top: axesArea.y2,
          width: axesArea.width,
          height: axesArea.height,
        }}
      />
      <ChartPeriodNavigation
        navigation={navigation}
        area={axesArea}
        labelsHeight={labelsHeight}
      />
    </>
  );
};

type Props = {
  area: Area;
  labelsHeight: number;
  navigation?: PeriodNavigation;
  hasEndAxis?: boolean;
};
