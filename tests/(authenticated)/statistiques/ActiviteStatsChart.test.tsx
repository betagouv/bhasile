import { render, screen } from "@testing-library/react";

import { ExportContext } from "@/contexts/ExportContext";

import { ActiviteStatsChart } from "../../../src/app/(authenticated)/(with-menu)/statistiques/_components/activite/ActiviteStatsChart";

vi.mock("@/contexts/StatistiquesContext", () => ({
  useStatistiquesContext: () => ({
    statistiques: { activite: { byMonth: [] } },
  }),
}));

vi.mock("@/app/components/common/LineChart", () => ({
  default: ({ data }: { data: { labels: string[] } }) => (
    <div data-testid="line-chart">{data.labels.length} mois</div>
  ),
}));

const renderChart = (isExporting: boolean) =>
  render(
    <ExportContext.Provider value={isExporting}>
      <ActiviteStatsChart />
    </ExportContext.Provider>
  );

describe("ActiviteStatsChart", () => {
  it("affiche le sélecteur de type d'activité et 12 mois hors export", () => {
    renderChart(false);

    expect(screen.getByText("Indisponibles")).toBeInTheDocument();
    expect(screen.getByTestId("line-chart")).toHaveTextContent("12 mois");
  });

  it("affiche le graphique sans sélecteur, sur 6 mois, à l'export", () => {
    renderChart(true);

    expect(screen.queryByText("Indisponibles")).not.toBeInTheDocument();
    expect(screen.getByTestId("line-chart")).toHaveTextContent("6 mois");
  });
});
