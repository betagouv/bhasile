import { ReactElement } from "react";

import { SpreadsheetImport } from "@/components/SpreadsheetImport";
import { MODELE_RMU_LINK } from "@/constants";

export default function CockpitAdminRmuImport(): ReactElement {
  return (
    <SpreadsheetImport
      endpoint="/api/rmu-imports"
      label="Fichier de suivi RMU"
      intro={
        <>
          Téléversez ici le fichier de suivi des sorties administratives d’une
          région.
          <br />
          Il doit respecter le format du fichier d’exemple ci-après : tant qu’il
          contient des erreurs, rien n’est chargé.
        </>
      }
      exampleHref={MODELE_RMU_LINK}
    />
  );
}
