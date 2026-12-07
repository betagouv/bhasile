"use client";

import dayjs from "dayjs";
import { ReactElement, useMemo, useState } from "react";

import { ChartLegend } from "@/app/components/ChartLegend";
import { DoubleYAxisBarLineChart } from "@/app/components/common/DoubleYAxisBarLineChart";
import {
  TimePeriod,
  TimePeriodSelector,
} from "@/app/components/common/TimePeriodSelector";
import { getNow } from "@/app/utils/now.util";
import { formatNumber } from "@/app/utils/number.util";
import {
  formatPeriodLabel,
  getDisplayedPeriods,
  getYearRangeMonths,
} from "@/app/utils/statistiques-period.util";
import { ChartWithLegendLayout } from "@/components/chart-with-legend-layout/ChartWithLegendLayout";
import { ChartPeriodNavigation } from "@/components/ChartPeriodNavigation";
import { EVALUATION_START_YEAR } from "@/constants";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";
import { usePeriodWindow } from "@/hooks/usePeriodWindow";
import type { ValueAxisOptions } from "@/utils/bar-line-chart.util";

export const EvaluationChart = ({
  startYear,
  endYear,
}: Props): ReactElement => {
  const { statistiques } = useStatistiquesContext();
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("byYear");

  const evaluationPeriodData = useMemo(() => {
    const { startMonth, endMonth } = getYearRangeMonths(startYear, endYear);

    return getDisplayedPeriods(
      statistiques.controleQualite?.[timePeriod] || [],
      EVALUATION_START_YEAR,
      startMonth,
      endMonth,
      timePeriod
    ).filter(
      (periodItem) =>
        timePeriod !== "byMonth" ||
        !dayjs(periodItem.date).isAfter(getNow(), "month")
    );
  }, [startYear, endYear, statistiques.controleQualite, timePeriod]);

  const { visiblePeriods: filteredEvaluationPeriodData, navigation } =
    usePeriodWindow(evaluationPeriodData, { resetKey: timePeriod });

  const chartData = useMemo(() => {
    const labels = filteredEvaluationPeriodData.map((periodItem) =>
      formatPeriodLabel(periodItem.date, timePeriod)
    );

    const nbStructuresEvaluees = filteredEvaluationPeriodData.map(
      (periodItem) => Number(periodItem.nbStructuresEvaluees) || 0
    );

    const moyenneGenerale = filteredEvaluationPeriodData.map((periodItem) =>
      periodItem.noteGenerale === null ? null : Number(periodItem.noteGenerale)
    );

    return {
      labels,
      barsSeries: [moyenneGenerale],
      lineSeries: nbStructuresEvaluees,
    };
  }, [filteredEvaluationPeriodData, timePeriod]);

  const colors = useMemo(
    () => ({
      bars: ["#FA7659"],
      line: "var(--blue-france-sun-113-625)",
    }),
    []
  );

  return (
    <div className="break-inside-avoid">
      <h4 className="text-title-blue-france text-lg" id="structure-stats-table">
        Évaluations
      </h4>
      <ChartWithLegendLayout
        chart={
          <ChartPeriodNavigation navigation={navigation}>
            <DoubleYAxisBarLineChart
              data={chartData}
              colors={colors}
              leftAxisLabel="Note"
              rightAxisLabel="Nb structures"
              barsAxis={NOTE_AXIS}
              lineAxis={NB_STRUCTURES_AXIS}
            />
          </ChartPeriodNavigation>
        }
        legend={
          <>
            <TimePeriodSelector
              timePeriod={timePeriod}
              setTimePeriod={setTimePeriod}
            />
            <ChartLegend
              label="Moyenne générale de la note totale"
              color="#FA7659"
            />
            <ChartLegend
              label="Nombre de structures évaluées"
              color="var(--border-action-high-blue-france)"
              type="line"
            />
          </>
        }
      />
      <span className="italic">
        Seules les structures autorisées (CADA et CPH) sont concernées par les
        évaluations. Seuls les EIG déclarés via démarches numériques sont
        affichés.
      </span>
    </div>
  );
};

const NOTE_AXIS: ValueAxisOptions = {
  labelInterpolationFnc: (value: number | string) =>
    formatNumber(value, { maximumFractionDigits: 2 }),
};

const NB_STRUCTURES_AXIS: ValueAxisOptions = { onlyInteger: true };

type Props = {
  startYear?: number;
  endYear?: number;
};
