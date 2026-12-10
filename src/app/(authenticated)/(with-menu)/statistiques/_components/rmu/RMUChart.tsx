"use client";

import { ReactElement, useMemo, useState } from "react";

import { ChartLegend } from "@/app/components/ChartLegend";
import BarChart from "@/app/components/common/BarChart";
import {
  TimePeriod,
  TimePeriodSelector,
} from "@/app/components/common/TimePeriodSelector";
import {
  formatPeriodLabel,
  getDisplayedPeriods,
} from "@/app/utils/statistiques-period.util";
import { ChartWithLegendLayout } from "@/components/chart-with-legend-layout/ChartWithLegendLayout";
import { START_YEAR } from "@/constants";
import { useExportContext } from "@/contexts/ExportContext";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";
import { usePeriodWindow } from "@/hooks/usePeriodWindow";

export const RMUChart = ({ startMonth, endMonth }: Props): ReactElement => {
  const { statistiques } = useStatistiquesContext();
  const isExporting = useExportContext();
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("byYear");

  const effectiveTimePeriod: TimePeriod = isExporting ? "byMonth" : timePeriod;

  const rmuPeriodData = useMemo(
    () =>
      getDisplayedPeriods(
        statistiques.rmu?.[effectiveTimePeriod] || [],
        START_YEAR,
        startMonth,
        endMonth,
        effectiveTimePeriod
      ),
    [statistiques, effectiveTimePeriod, startMonth, endMonth]
  );

  const { visiblePeriods: visibleRmuPeriodData, navigation } = usePeriodWindow(
    rmuPeriodData,
    effectiveTimePeriod
  );

  const chartData = useMemo(() => {
    const labels = visibleRmuPeriodData.map((periodStat) =>
      formatPeriodLabel(periodStat.date, effectiveTimePeriod)
    );

    const referesEngagesTotal = visibleRmuPeriodData.map(
      (periodStat) => Number(periodStat.referesEngages) || 0
    );
    const referesExecutesTotal = visibleRmuPeriodData.map(
      (periodStat) => Number(periodStat.referesExecutes) || 0
    );

    return {
      labels,
      series: [referesEngagesTotal, referesExecutesTotal],
    };
  }, [visibleRmuPeriodData, effectiveTimePeriod]);

  const colors = useMemo(() => ["#BD987A", "#EAC7AD"], []);
  const options = useMemo(
    () => ({
      axisY: { offset: 50 },
      axisX: { showGrid: false },
    }),
    []
  );

  return (
    <>
      <h4 className="text-title-blue-france text-lg">
        RMU engagés et exécutés
      </h4>
      <ChartWithLegendLayout
        chart={
          <BarChart
            navigation={navigation}
            data={chartData}
            options={options}
            colors={colors}
            axisYLabel="Nb RMU"
          />
        }
        legend={
          <>
            <TimePeriodSelector
              timePeriod={effectiveTimePeriod}
              setTimePeriod={setTimePeriod}
            />
            <ChartLegend
              label="Référés mesures utiles engagés"
              color="var(--brown-opera-main-680)"
            />
            <ChartLegend
              label="Référés mesures utiles exécutés"
              color="var(--brown-opera-850-200)"
            />
          </>
        }
      />
    </>
  );
};

type Props = {
  startMonth?: string;
  endMonth?: string;
};
