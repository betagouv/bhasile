import { useMemo, useState } from "react";

import { MAX_DISPLAYED_TIME_PERIODS } from "@/app/utils/statistiques-period.util";
import { useExportContext } from "@/contexts/ExportContext";
import { getPeriodWindow } from "@/utils/period-window.util";

export const usePeriodWindow = <T>(
  periods: T[],
  { windowSize = MAX_DISPLAYED_TIME_PERIODS, resetKey = "" }: Options = {}
) => {
  const isExporting = useExportContext();
  const [offset, setOffset] = useState({ resetKey, periodsBack: 0 });

  const requestedPeriodsBack =
    isExporting || offset.resetKey !== resetKey ? 0 : offset.periodsBack;
  const {
    start,
    end,
    periodsBack,
    maxPeriodsBack,
    earlierPeriodsBack,
    laterPeriodsBack,
  } = getPeriodWindow({
    periodsCount: periods.length,
    windowSize,
    periodsBack: requestedPeriodsBack,
  });

  const visiblePeriods = useMemo(
    () => periods.slice(start, end),
    [periods, start, end]
  );

  return {
    visiblePeriods,
    navigation: {
      isNavigable: !isExporting && maxPeriodsBack > 0,
      canGoBack: periodsBack < maxPeriodsBack,
      canGoForward: periodsBack > 0,
      goBack: () => setOffset({ resetKey, periodsBack: earlierPeriodsBack }),
      goForward: () => setOffset({ resetKey, periodsBack: laterPeriodsBack }),
    },
  };
};

export type PeriodNavigation = ReturnType<typeof usePeriodWindow>["navigation"];

type Options = {
  windowSize?: number;
  resetKey?: string;
};
