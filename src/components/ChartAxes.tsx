"use client";

import { Button } from "@codegouvfr/react-dsfr/Button";
import type { Area } from "chartist";
import { ReactElement } from "react";

import { getXAxisLabelsBandStyle } from "@/app/utils/chart.util";
import { cn } from "@/app/utils/classname.util";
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
      {navigation?.isNavigable && (
        <div
          className="absolute flex items-center justify-between pointer-events-none"
          style={getXAxisLabelsBandStyle(axesArea, labelsHeight)}
        >
          <Button
            iconId="fr-icon-arrow-left-s-line"
            priority="tertiary no outline"
            size="small"
            className={ARROW_CLASSNAME}
            title="Périodes précédentes"
            disabled={!navigation.canGoBack}
            onClick={navigation.goBack}
          />
          <Button
            iconId="fr-icon-arrow-right-s-line"
            priority="tertiary no outline"
            size="small"
            className={ARROW_CLASSNAME}
            title="Périodes suivantes"
            disabled={!navigation.canGoForward}
            onClick={navigation.goForward}
          />
        </div>
      )}
    </>
  );
};

const ARROW_CLASSNAME =
  "rounded-full bg-contrast-grey! pointer-events-auto size-7! min-h-7! p-0! justify-center translate-y-0.5 before:mr-0!";

type Props = {
  area: Area;
  labelsHeight: number;
  navigation?: PeriodNavigation;
  hasEndAxis?: boolean;
};
