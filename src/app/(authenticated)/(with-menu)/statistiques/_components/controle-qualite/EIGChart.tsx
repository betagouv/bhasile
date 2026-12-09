"use client";

import { ReactElement, useMemo, useState } from "react";

import { ChartLegend } from "@/app/components/ChartLegend";
import { StackedBarChart } from "@/app/components/common/StackedBarChart";
import {
  TimePeriod,
  TimePeriodSelector,
} from "@/app/components/common/TimePeriodSelector";
import { formatDate } from "@/app/utils/date.util";
import { getLastDisplayedPeriods } from "@/app/utils/statistiques-period.util";
import { ChartWithLegendLayout } from "@/components/chart-with-legend-layout/ChartWithLegendLayout";
import { EIG_START_YEAR } from "@/constants";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";

export const EIGChart = ({ startYear, endYear }: Props): ReactElement => {
  const { statistiques } = useStatistiquesContext();
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("byYear");

  const chartData = useMemo(() => {
    const startMonth = `${startYear?.toString()}-01`;
    const endMonth = `${endYear?.toString()}-01`;

    const sortedEigPeriodData =
      startYear && endYear
        ? getLastDisplayedPeriods(
            statistiques.controleQualite?.[timePeriod] || [],
            EIG_START_YEAR,
            startMonth,
            endMonth,
            timePeriod
          )
        : getLastDisplayedPeriods(
            statistiques.controleQualite?.[timePeriod] || [],
            EIG_START_YEAR
          );

    const labels = sortedEigPeriodData.map((periodStat) => {
      const date = new Date(periodStat.date);

      if (timePeriod === "byMonth") {
        return formatDate(date, {
          month: "short",
          year: "numeric",
        }).toLocaleUpperCase();
      }

      if (timePeriod === "byTrimester") {
        const quarter = Math.floor(date.getMonth() / 3) + 1;
        return `T${quarter} ${date.getFullYear()}`;
      }

      return date.getFullYear().toString();
    });

    const nbEigTotal = sortedEigPeriodData.map(
      (periodStat) => Number(periodStat.nbEig) || 0
    );
    const nbEigComportementViolent = sortedEigPeriodData.map(
      (periodStat) => Number(periodStat.nbEigComportementViolent) || 0
    );

    const nbEigSansComportementViolent = nbEigTotal.map(
      (total, index) => total - nbEigComportementViolent[index]
    );

    return {
      labels,
      series: [nbEigComportementViolent, nbEigSansComportementViolent],
    };
  }, [statistiques, timePeriod, startYear, endYear]);

  const colors = useMemo(() => ["#4F9D91", "#73E0CF"], []);

  return (
    <>
      <h4 className="text-title-blue-france text-lg">
        Événements indésirables graves
      </h4>
      <ChartWithLegendLayout
        chart={
          <StackedBarChart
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
