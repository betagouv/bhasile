"use client";

import { Button } from "@codegouvfr/react-dsfr/Button";
import type { Area } from "chartist";
import { ReactElement } from "react";

import { getXAxisLabelsBandStyle } from "@/app/utils/chart.util";
import type { PeriodNavigation } from "@/hooks/usePeriodWindow";

export const ChartPeriodNavigation = ({
  navigation,
  area,
  labelsHeight,
}: Props): ReactElement | null => {
  if (!navigation?.isNavigable) {
    return null;
  }

  return (
    <div
      className="absolute flex items-center justify-between pointer-events-none"
      style={getXAxisLabelsBandStyle(area, labelsHeight)}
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
  );
};

const ARROW_CLASSNAME =
  "rounded-full bg-contrast-grey! pointer-events-auto size-7! min-h-7! p-0! justify-center translate-y-0.5 before:mr-0!";

type Props = {
  navigation?: PeriodNavigation;
  area: Area;
  labelsHeight: number;
};
