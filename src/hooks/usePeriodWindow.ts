import { useMemo, useState } from "react";

import type { TimePeriod } from "@/app/components/common/TimePeriodSelector";
import { PERIOD_WINDOW_SIZES } from "@/app/utils/statistiques-period.util";
import { useExportContext } from "@/contexts/ExportContext";
import { getPeriodWindow } from "@/utils/period-window.util";

export const usePeriodWindow = <T>(periods: T[], timePeriod: TimePeriod) => {
  const isExporting = useExportContext();
  const [offset, setOffset] = useState({ timePeriod, periodsBack: 0 });

  const requestedPeriodsBack =
    offset.timePeriod === timePeriod ? offset.periodsBack : 0;
  const {
    start,
    end,
    periodsBack,
    maxPeriodsBack,
    earlierPeriodsBack,
    laterPeriodsBack,
  } = getPeriodWindow({
    periodsCount: periods.length,
    windowSize: PERIOD_WINDOW_SIZES[timePeriod],
    periodsBack: requestedPeriodsBack,
  });

  const visiblePeriods = useMemo(
    () => (isExporting ? periods : periods.slice(start, end)),
    [isExporting, periods, start, end]
  );

  return {
    visiblePeriods,
    navigation: {
      isNavigable: !isExporting && maxPeriodsBack > 0,
      canGoBack: periodsBack < maxPeriodsBack,
      canGoForward: periodsBack > 0,
      goBack: () => setOffset({ timePeriod, periodsBack: earlierPeriodsBack }),
      goForward: () => setOffset({ timePeriod, periodsBack: laterPeriodsBack }),
    },
  };
};

export type PeriodNavigation = ReturnType<typeof usePeriodWindow>["navigation"];
