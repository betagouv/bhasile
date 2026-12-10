"use client";

import { ReactElement, useMemo, useState } from "react";

import { ChartLegend } from "@/app/components/ChartLegend";
import { StackedBarChart } from "@/app/components/common/StackedBarChart";
import {
  TimePeriod,
  TimePeriodSelector,
} from "@/app/components/common/TimePeriodSelector";
import {
  formatPeriodLabel,
  getDisplayedPeriods,
  getYearRangeMonths,
} from "@/app/utils/statistiques-period.util";
import { ChartWithLegendLayout } from "@/components/chart-with-legend-layout/ChartWithLegendLayout";
import { EIG_START_YEAR } from "@/constants";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";
import { usePeriodWindow } from "@/hooks/usePeriodWindow";

export const EIGChart = ({ startYear, endYear }: Props): ReactElement => {
  const { statistiques } = useStatistiquesContext();
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("byYear");

  const eigPeriodData = useMemo(() => {
    const { startMonth, endMonth } = getYearRangeMonths(startYear, endYear);

    return getDisplayedPeriods(
      statistiques.controleQualite?.[timePeriod] || [],
      EIG_START_YEAR,
      startMonth,
      endMonth,
      timePeriod
    );
  }, [statistiques, timePeriod, startYear, endYear]);

  const { visiblePeriods: visibleEigPeriodData, navigation } = usePeriodWindow(
    eigPeriodData,
    timePeriod
  );

  const chartData = useMemo(() => {
    const labels = visibleEigPeriodData.map((periodStat) =>
      formatPeriodLabel(periodStat.date, timePeriod)
    );

    const nbEigTotal = visibleEigPeriodData.map(
      (periodStat) => Number(periodStat.nbEig) || 0
    );
    const nbEigComportementViolent = visibleEigPeriodData.map(
      (periodStat) => Number(periodStat.nbEigComportementViolent) || 0
    );

    const nbEigSansComportementViolent = nbEigTotal.map(
      (total, index) => total - nbEigComportementViolent[index]
    );

    return {
      labels,
      series: [nbEigComportementViolent, nbEigSansComportementViolent],
    };
  }, [visibleEigPeriodData, timePeriod]);

  const colors = useMemo(() => ["#4F9D91", "#73E0CF"], []);

  return (
    <>
      <h4 className="text-title-blue-france text-lg">
        Événements indésirables graves
      </h4>
      <ChartWithLegendLayout
        chart={
          <StackedBarChart
            navigation={navigation}
            data={chartData}
            colors={colors}
            axisYLabel="Nb EIG"
          />
        }
        legend={
          <>
            <TimePeriodSelector
              timePeriod={timePeriod}
              setTimePeriod={setTimePeriod}
            />
            <ChartLegend
              label="Nombre d’EIG au motif de “comportement violent”"
              color="#4F9D91"
            />
            <ChartLegend
              label="Nombre d’EIG au motif autre que “comportement violent”"
              color="var(--green-menthe-850-200)"
            />
          </>
        }
      />
    </>
  );
};

type Props = {
  startYear?: number;
  endYear?: number;
};
