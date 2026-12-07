import { ReactElement } from "react";

import { ChartLegend } from "@/app/components/ChartLegend";
import { StackedBarLineChart } from "@/app/components/common/StackedBarLineChart";
import { getYearRange } from "@/app/utils/date.util";
import { getCurrentYear } from "@/app/utils/now.util";
import { ChartWithLegendLayout } from "@/components/chart-with-legend-layout/ChartWithLegendLayout";
import { ChartPeriodNavigation } from "@/components/ChartPeriodNavigation";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";
import { usePeriodWindow } from "@/hooks/usePeriodWindow";
import { FinanceByYearScopeStat } from "@/schemas/api/statistique.schema";
import { getCompletudeChartData } from "@/utils/statistiques.util";

import { ClosedStructuresDisclaimer } from "../ClosedStructuresDisclaimer";
import { FinanceChartLabel } from "./FinanceChartLabel";

const CHART_COLORS = {
  bars: ["#18753CB2", "#CE0500B2"],
  line: "var(--blue-france-sun-113-625)",
};

export const BalanceChart = ({ startYear, endYear }: Props): ReactElement => {
  const { statistiques } = useStatistiquesContext();

  const { years } = getYearRange({ startYear, endYear });

  const { visiblePeriods: displayedYears, navigation } = usePeriodWindow(
    years.filter((year) => year < getCurrentYear()).reverse()
  );

  const yearsWithBudget = displayedYears.map((year) => ({
    year,
    budget: statistiques.finance.byYear.find((budget) => budget.year === year),
  }));

  const getPropertySerie = (propertyName: keyof FinanceByYearScopeStat) =>
    yearsWithBudget.map((budget) =>
      Number(budget.budget?.total[propertyName] ?? 0)
    );

  const excedentCumule = getPropertySerie("excedentCumule");
  const deficitCumule = getPropertySerie("deficitCumule");
  const chartData = {
    labels: yearsWithBudget.map((budget) => budget.year.toString()),
    barsSeries: [excedentCumule, deficitCumule.map((deficit) => -deficit)],
    lineSeries: excedentCumule.map(
      (excedent, index) => excedent - deficitCumule[index]
    ),
    ...getCompletudeChartData(
      yearsWithBudget.map((budget) => budget.budget?.total.completude)
    ),
  };

  return (
    <>
      <h4 className="text-title-blue-france text-lg" id="structure-stats-table">
        Excédents et déficits cumulés
      </h4>
      <ChartWithLegendLayout
        chart={
          <>
            <ChartPeriodNavigation navigation={navigation}>
              <StackedBarLineChart
                data={chartData}
                colors={CHART_COLORS}
                axisYLabel="Montant (€)"
                renderLabel={(label, index) => (
                  <FinanceChartLabel
                    chartData={chartData}
                    label={label}
                    index={index}
                  />
                )}
              />
            </ChartPeriodNavigation>
            <ClosedStructuresDisclaimer />
          </>
        }
        legend={
          <>
            <ChartLegend label="Excédents" color="#18753CB2" />
            <ChartLegend label="Déficits" color="#CE0500B2" />
            <ChartLegend
              label="Cumul des montants des déficits et excédents"
              color="var(--border-action-high-blue-france)"
              type="line"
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
