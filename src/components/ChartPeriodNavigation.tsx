"use client";

import { Button } from "@codegouvfr/react-dsfr/Button";
import { ReactElement, ReactNode } from "react";

import type { PeriodNavigation } from "@/hooks/usePeriodWindow";

export const ChartPeriodNavigation = ({
  navigation,
  children,
}: Props): ReactElement => {
  if (!navigation.isNavigable) {
    return <>{children}</>;
  }

  return (
    <div className="flex items-end">
      <Button
        iconId="fr-icon-arrow-left-s-line"
        priority="tertiary no outline"
        size="small"
        className={ARROW_CLASSNAME}
        title="Périodes précédentes"
        disabled={!navigation.canGoBack}
        onClick={navigation.goBack}
      />
      <div className="flex-1 min-w-0">{children}</div>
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

const ARROW_CLASSNAME = "rounded-full bg-contrast-grey! mb-4";

type Props = {
  navigation: PeriodNavigation;
  children: ReactNode;
};
