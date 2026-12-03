"use client";

import { Button } from "@codegouvfr/react-dsfr/Button";
import dayjs from "dayjs";
import { ReactElement, useState } from "react";

import LineChart from "@/app/components/common/LineChart";
import { getMonthsBetween, toMonthKey } from "@/app/utils/date.util";
import { getNow } from "@/app/utils/now.util";
import { formatCompactNumber } from "@/app/utils/number.util";
import { ChartWithLegendLayout } from "@/components/chart-with-legend-layout/ChartWithLegendLayout";
import { useExportContext } from "@/contexts/ExportContext";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";
import { ActiviteByMonthStat } from "@/schemas/api/statistique.schema";

import {
  TypeActiviteKey,
  typesActivite,
} from "../../../structures/[id]/_components/_activite/activite.constants";
import { ActiviteTypes } from "../../../structures/[id]/_components/_activite/ActiviteTypes";

export const ActiviteStatsChart = ({
  startMonth,
  endMonth,
}: Props): ReactElement => {
  const { statistiques } = useStatistiquesContext();
  const isExporting = useExportContext();

  const [typeActivite, setTypeActivite] = useState<TypeActiviteKey>(
    "placesIndisponibles"
  );

  const [monthsBack, setMonthsBack] = useState(0);

  const lastClosedMonth = dayjs(getNow()).subtract(1, "month");
  const firstActivite = statistiques.activite.byMonth[0];
  const firstMonth = firstActivite
    ? dayjs(firstActivite.date)
    : lastClosedMonth.subtract(WINDOW_MONTHS - 1, "month");
  const allMonths = getMonthsBetween(
    firstMonth.toISOString(),
    lastClosedMonth.toISOString()
  );
  const maxMonthsBack = Math.max(0, allMonths.length - WINDOW_MONTHS);
  const currentMonthsBack = Math.min(monthsBack, maxMonthsBack);
  const windowEnd = allMonths.length - currentMonthsBack;
  const selectedMonths =
    isExporting && startMonth && endMonth
      ? getMonthsBetween(startMonth, endMonth)
      : allMonths.slice(Math.max(0, windowEnd - WINDOW_MONTHS), windowEnd);

  const getCurrentActivite = (
    activites: ActiviteByMonthStat[],
    date: dayjs.Dayjs
  ): ActiviteByMonthStat | undefined =>
    activites.find(
      (activite) =>
        toMonthKey(new Date(activite.date)) === date.format("YYYY-MM")
    );

  const getActivitesData = (): (number | null)[] => {
    return selectedMonths.map((selectedMonth) => {
      const currentActivite = getCurrentActivite(
        statistiques.activite.byMonth,
        selectedMonth
      );
      if (currentActivite) {
        return (
          ((currentActivite?.[typeActivite] as number) /
            currentActivite?.placesEnregistreesDna) *
          100
        );
      }
      return null;
    });
  };

  const getSeuilCahierDesCharges = (): number[] => {
    const currentActivites: (ActiviteByMonthStat | undefined)[] =
      selectedMonths.map((selectedMonth) => {
        return getCurrentActivite(statistiques.activite.byMonth, selectedMonth);
      });
    return currentActivites.map(() => typesActivite[typeActivite]?.seuil || 0);
  };

  return (
    <div className="w-full">
      {!isExporting && (
        <div className="flex pb-6">
          <ActiviteTypes
            typeActivite={typeActivite}
            setTypeActivite={setTypeActivite}
            isCphStructure={false}
          />
        </div>
      )}
      <ChartWithLegendLayout
        chartWidth="fill"
        chart={
          <div className="flex items-end">
            {!isExporting && (
              <Button
                iconId="fr-icon-arrow-left-s-line"
                priority="tertiary no outline"
                size="small"
                className={ARROW_CLASSNAME}
                title="Mois précédents"
                disabled={currentMonthsBack === maxMonthsBack}
                onClick={() =>
                  setMonthsBack(
                    Math.min(currentMonthsBack + STEP_MONTHS, maxMonthsBack)
                  )
                }
              />
            )}
            <div className="flex-1">
              <LineChart
                axisYLabel="% des places DNA"
                data={{
                  labels: selectedMonths.map((month) =>
                    month.format("MMM[\n]YYYY").toUpperCase()
                  ),
                  series: [getActivitesData(), getSeuilCahierDesCharges()],
                }}
                options={{
                  fullWidth: true,
                  chartPadding: { top: 15, right: 40, bottom: 5, left: 10 },
                  axisX: {
                    showGrid: false,
                    offset: 45,
                  },
                  axisY: {
                    offset: 50,
                    labelInterpolationFnc: (value) =>
                      `${formatCompactNumber(value as number)} %`,
                  },
                }}
              />
            </div>
            {!isExporting && (
              <Button
                iconId="fr-icon-arrow-right-s-line"
                priority="tertiary no outline"
                size="small"
                className={ARROW_CLASSNAME}
                title="Mois suivants"
                disabled={currentMonthsBack === 0}
                onClick={() =>
                  setMonthsBack(Math.max(currentMonthsBack - STEP_MONTHS, 0))
                }
              />
            )}
          </div>
        }
        legend={
          <>
            <div className="pb-2 flex items-center text-sm">
              <div className="w-10 border-b-2 border-b-background-flat-blue-france mr-2 shrink-0 grow-0" />
              {typesActivite[typeActivite]?.label}
            </div>
            <div className="pb-2 flex items-center text-sm">
              <div className="w-10 border-b-2 border-default-blue-france border-dashed mr-2 shrink-0 grow-0" />
              Seuil cahier des charges
            </div>
          </>
        }
      />
    </div>
  );
};

const WINDOW_MONTHS = 6;
const STEP_MONTHS = 3;
const ARROW_CLASSNAME = "rounded-full bg-contrast-grey! mb-4";

type Props = {
  startMonth?: string;
  endMonth?: string;
};
