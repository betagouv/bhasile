"use client";

import { ReactElement } from "react";

import { useOperateurAccess } from "@/hooks/useOperateurAccess";
import { ZoneOption } from "@/types/agent.type";
import { OperateurGrantApiRead } from "@/types/operateur-user.type";

import { GrantsEditor } from "./GrantsEditor";
import { OperateurReadOnlyNotice } from "./OperateurReadOnlyNotice";

export const OperateurGrantsFields = ({
  access,
  zones,
  contactGrants = [],
  error,
}: Props): ReactElement => (
  <>
    {/* TODO: supprimer la notice à l'ouverture de l'écriture aux opérateurs (NEXT_PUBLIC_ECRITURE_OUVERTE_OPERATEURS) */}
    <OperateurReadOnlyNotice />
    {access.hasRemovedStructureGrants && (
      <p className="fr-message fr-message--info mb-4">
        Les accès aux structures de l’ancien opérateur ont été retirés.
      </p>
    )}
    <GrantsEditor
      grants={access.grants}
      contactGrants={contactGrants}
      onChange={access.setGrants}
      zones={zones}
      structures={access.structures}
      conflict={access.conflict}
      onPendingChange={access.setHasPendingGrant}
    />
    {access.isNationalGrantSuggested && (
      <p className="fr-message fr-message--info mt-4">
        Ces accès couvrent toutes les structures de l’opérateur. Vérifiez qu’un
        accès national ne conviendrait pas mieux.
      </p>
    )}
    {access.hasPendingGrant && (
      <p className="fr-message fr-message--info mt-4">
        Complétez ou retirez l’accès en cours avant d’enregistrer.
      </p>
    )}
    {error && <p className="fr-error-text">{error}</p>}
  </>
);

type Props = {
  access: ReturnType<typeof useOperateurAccess>;
  zones: ZoneOption[];
  contactGrants?: OperateurGrantApiRead[];
  error?: string;
};
