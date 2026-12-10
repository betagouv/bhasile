"use client";

import { ReactElement } from "react";

import { OperateurAutocomplete } from "@/app/components/forms/autocomplete/OperateurAutocomplete";
import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useOperateurAccess } from "@/hooks/useOperateurAccess";
import { useOperateurUsers } from "@/hooks/useOperateurUsers";
import { NO_GRANT_ERROR } from "@/schemas/api/operateur-user.schema";
import { ZoneOption } from "@/types/agent.type";
import { FetchState } from "@/types/fetch-state.type";
import { OperateurUserApiRead } from "@/types/operateur-user.type";
import { canHaveNoGrant, getGrantTargetKey } from "@/utils/grant.util";

import { AccountAccessSection } from "./AccountAccessSection";
import { AccountInfoSection } from "./AccountInfoSection";
import { OperateurGrantsFields } from "./OperateurGrantsFields";

export const OperateurAccountDetail = ({
  operateurUser,
  zones,
}: Props): ReactElement => {
  const { updateOperateurUserAccess } = useOperateurUsers();
  const isContactOnlyAllowed = canHaveNoGrant(operateurUser);
  const { getFetchState } = useFetchState();
  const { mutate: save } = useSaveMutation(SAVE_KEY, updateOperateurUserAccess);
  const access = useOperateurAccess(
    { operateur: operateurUser.operateur, grants: operateurUser.grants },
    zones,
    isContactOnlyAllowed
  );
  const isSaving = getFetchState(SAVE_KEY) === FetchState.LOADING;

  return (
    <>
      <AccountAccessSection
        status={operateurUser.status}
        accessLabel="ses accès"
        saveLabel="Enregistrer les accès"
        isChanged={
          access.operateur.id !== operateurUser.operateur.id ||
          toAccessKey(access.grants) !== toAccessKey(operateurUser.grants)
        }
        canSave={!isSaving && access.canSave}
        onSave={() =>
          save(operateurUser.id, {
            status: "ACTIVATED",
            ...access.toApiAccess(),
          })
        }
      >
        <h3 className="fr-h6 text-title-blue-france">Gestion des accès</h3>
        <OperateurGrantsFields
          access={access}
          zones={zones}
          contactGrants={operateurUser.contactGrants}
          error={
            access.grants.length === 0 && !isContactOnlyAllowed
              ? NO_GRANT_ERROR
              : undefined
          }
        />
      </AccountAccessSection>
      <AccountInfoSection
        account={operateurUser}
        isSaving={isSaving}
        onDeactivate={async (id) =>
          (await save(id, { status: "DEACTIVATED" })) !== null
        }
      >
        <OperateurAutocomplete
          id="operateur-rattache"
          label="Opérateur rattaché"
          operateurName={access.operateur.name}
          setOperateurName={access.setOperateurName}
          setOperateurId={access.setOperateurId}
        />
      </AccountInfoSection>
    </>
  );
};

const toAccessKey = (grants: OperateurUserApiRead["grants"]): string =>
  grants.map((grant) => `${getGrantTargetKey(grant)}=${grant.role}`).join("|");

const SAVE_KEY = "operateur-account-save";

type Props = {
  operateurUser: OperateurUserApiRead;
  zones: ZoneOption[];
};
