import Alert from "@codegouvfr/react-dsfr/Alert";
import { ReactElement } from "react";

import { ExternalLink } from "@/app/components/common/ExternalLink";
import { BHASILE_CONTACT_EMAIL } from "@/constants";

export default function AjoutStructureIndisponible(): ReactElement {
  return (
    <div className="max-w-150 my-10">
      <Alert
        title="Le formulaire d’ajout de structure n’est plus disponible"
        description={
          <>
            <span className="block mb-2">
              Les structures sont désormais créées directement dans Bhasile par
              les services de l’État (DDETS ou DREETS) chargés du suivi de votre
              structure.
            </span>
            <span className="block">
              Une question sur Bhasile ? Écrivez-nous à{" "}
              <ExternalLink
                url={`mailto:${BHASILE_CONTACT_EMAIL}`}
                title={BHASILE_CONTACT_EMAIL}
              />
              .
            </span>
          </>
        }
        severity="info"
      />
    </div>
  );
}
