"use client";

import { useRouter } from "next/navigation";
import { ReactElement } from "react";

import { Block } from "@/app/components/common/Block";
import { DocumentDownloadDropdown } from "@/app/components/download/DocumentDownloadDropdown";
import { InformationCard } from "@/app/components/InformationCard";
import { useCanDoOnStructure } from "@/app/hooks/useCanUpdateStructure";
import { useUserAction } from "@/app/hooks/useUserAction";
import { getTypePlacesDownloadContent } from "@/app/utils/spreadsheet-download/structure-spreadsheet-download.util";
import { getMostRecentMillesime } from "@/app/utils/structure.util";
import { useStructureContext } from "@/contexts/StructureContext";

import { TypePlaceCharts } from "./TypePlaceCharts";
import { TypePlaceHistory } from "./TypePlaceHistory";

export const TypePlaceBlock = ({ startYear, endYear }: Props): ReactElement => {
  const { structure } = useStructureContext();
  const router = useRouter();
  const { trackTypePlacesSpreadsheetExport } = useUserAction();
  const canEdit = useCanDoOnStructure(structure, "updateTypePlaces");

  const currentTypologie = getMostRecentMillesime(
    structure.structureTypologies
  );

  return (
    <Block
      title="Type de places"
      iconClass="fr-icon-map-pin-2-line"
      onEdit={() => {
        router.push(`/structures/${structure.id}/modification/type-places`);
      }}
      entity={structure}
      entityType="Structure"
      canEdit={canEdit}
      downloadDropdown={
        <DocumentDownloadDropdown
          downloadContent={getTypePlacesDownloadContent(structure)}
          onDownload={() => {
            trackTypePlacesSpreadsheetExport(structure.id);
          }}
        />
      }
    >
      <div className="flex">
        <div className="pr-4">
          <InformationCard
            primaryInformation={currentTypologie?.placesAutorisees || "N/A"}
            secondaryInformation="places autorisées"
          />
        </div>
      </div>
      <div className="pt-12 flex">
        <TypePlaceCharts
          placesAutorisees={currentTypologie?.placesAutorisees || 0}
          placesPmr={currentTypologie?.pmr || 0}
          placesLgbt={currentTypologie?.lgbt || 0}
          placesFvvTeh={currentTypologie?.fvvTeh || 0}
          placesQPV={structure.currentPlaces.qpv}
          placesLogementsSociaux={structure.currentPlaces.logementsSociaux}
        />
      </div>
      <div className="pt-6">
        <TypePlaceHistory startYear={startYear} endYear={endYear} />
      </div>
    </Block>
  );
};

type Props = {
  startYear?: number;
  endYear?: number;
};
