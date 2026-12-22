"use client";

import { ReactElement } from "react";

import { NumberDisplay } from "@/app/components/common/NumberDisplay";
import { getPercentage } from "@/app/utils/common.util";
import { PieChart } from "@/components/pie-chart/PieChart";
import { useStatistiquesContext } from "@/contexts/StatistiquesContext";
import { BatiStat, TypeStructureStat } from "@/schemas/api/statistique.schema";
import { RepartitionLabel } from "@/types/adresse.type";

type VisualizationMode = "structures" | "places";

type PresenterProps = {
  colors: string[];
  typeAccessor: "structureTypes" | "structureBatis";
  visualization: VisualizationMode;
};

export const TypeChartPresenter = ({
  colors,
  typeAccessor,
  visualization,
}: PresenterProps): ReactElement => {
  const { statistiques } = useStatistiquesContext();
  const typeStructureAccessor = visualization;

  const placesTotal =
    typeAccessor === "structureTypes"
      ? statistiques.structures.totalPlaces
      : statistiques.structures.totalPlacesAdresse;

  const ratioTotal =
    visualization === "structures"
      ? statistiques.structures.totalStructures
      : placesTotal;

  const getStatItemLabel = (statItem: TypeStructureStat | BatiStat): string => {
    const labelAccessor = typeAccessor === "structureTypes" ? "type" : "bati";
    if (labelAccessor === "type" && "type" in statItem) {
      return statItem.type;
    }
    if (labelAccessor === "bati" && "bati" in statItem) {
      return RepartitionLabel[statItem.bati];
    }
    return "";
  };

  const getIntermediateLabel = () => {
    if (typeAccessor === "structureTypes") {
      return visualization === "structures" ? " " : "places en ";
    }
    return visualization === "structures"
      ? "structures en bâti "
      : "places en bâti ";
  };

  const visibleItems = statistiques.structures[typeAccessor]
    .map((statItem, index) => ({ statItem, color: colors[index] }))
    .filter(({ statItem }) => statItem[typeStructureAccessor] > 0);

  const calloutLabels = visibleItems.map(({ statItem }) => {
    const itemValue = statItem[typeStructureAccessor];
    return (
      <span className="text-sm" key={getStatItemLabel(statItem)}>
        <strong>
          <NumberDisplay value={itemValue} />
        </strong>{" "}
        {getIntermediateLabel()}
        {getStatItemLabel(statItem)}{" "}
        <span className="text-mention-grey">
          ({getPercentage(itemValue, ratioTotal)})
        </span>
      </span>
    );
  });

  return (
    <PieChart
      data={{
        labels: visibleItems.map(({ statItem }) => getStatItemLabel(statItem)),
        series: visibleItems.map(
          ({ statItem }) => statItem[typeStructureAccessor]
        ),
      }}
      options={{ showLabel: false }}
      size={154}
      colors={visibleItems.map(({ color }) => color)}
      calloutLabels={calloutLabels}
      calloutWidth={130}
      calloutPlacement="sides"
    />
  );
};
