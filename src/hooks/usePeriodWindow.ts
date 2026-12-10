import { useMemo, useState } from "react";

import type { TimePeriod } from "@/app/components/common/TimePeriodSelector";
import { PERIOD_WINDOW_SIZES } from "@/app/utils/statistiques-period.util";
import { useExportContext } from "@/contexts/ExportContext";

export const usePeriodWindow = <T>(periods: T[], timePeriod: TimePeriod) => {
  const isExporting = useExportContext();
  const [offset, setOffset] = useState({ timePeriod, periodsBack: 0 });

  const windowSize = PERIOD_WINDOW_SIZES[timePeriod];
  const step = Math.ceil(windowSize / 2);
  const maxPeriodsBack = Math.max(0, periods.length - windowSize);
  const periodsBack = Math.min(
    offset.timePeriod === timePeriod ? offset.periodsBack : 0,
    maxPeriodsBack
  );
  const end = periods.length - periodsBack;

  const visiblePeriods = useMemo(
    () =>
      isExporting ? periods : periods.slice(Math.max(0, end - windowSize), end),
    [isExporting, periods, end, windowSize]
  );

  const moveTo = (nextPeriodsBack: number) =>
    setOffset({ timePeriod, periodsBack: nextPeriodsBack });

  return {
    visiblePeriods,
    navigation: {
      isNavigable: !isExporting && maxPeriodsBack > 0,
      canGoBack: periodsBack < maxPeriodsBack,
      canGoForward: periodsBack > 0,
      goBack: () => moveTo(Math.min(periodsBack + step, maxPeriodsBack)),
      goForward: () => moveTo(Math.max(periodsBack - step, 0)),
    },
  };
};

export type PeriodNavigation = ReturnType<typeof usePeriodWindow>["navigation"];
