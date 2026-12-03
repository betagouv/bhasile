"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement, useMemo } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { formatPlural } from "@/app/utils/string.util";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useAgents } from "@/hooks/useAgents";
import { useOperateurUsers } from "@/hooks/useOperateurUsers";
import { usePendingAccounts } from "@/hooks/usePendingAccounts";
import { FetchState } from "@/types/fetch-state.type";
import { AccessRequest } from "@/types/pending-account.type";

export const AccountRefuseButton = ({
  accountId,
  accountLabel,
  requestKind,
  contactStructures,
}: Props): ReactElement => {
  const { updateAgentAccess } = useAgents();
  const { updateOperateurUserAccess } = useOperateurUsers();
  const { updatePendingAccount } = usePendingAccounts();
  const refuseAccount = {
    agent: updateAgentAccess,
    operateur: updateOperateurUserAccess,
    none: updatePendingAccount,
  }[requestKind ?? "none"];
  const { getFetchState } = useFetchState();
  const { mutate: refuse } = useSaveMutation(SAVE_KEY, (id: number) =>
    refuseAccount(id, { status: "DEACTIVATED" })
  );
  const modal = useMemo(
    () =>
      createModal({
        id: `account-refuse-modal-${accountId}`,
        isOpenedByDefault: false,
      }),
    [accountId]
  );
  const isSaving = getFetchState(SAVE_KEY) === FetchState.LOADING;
  const isContact = contactStructures.length > 0;

  return (
    <>
      <button
        type="button"
        className="fr-link font-bold"
        title={`Refuser l’accès de ${accountLabel}`}
        disabled={isSaving}
        onClick={() => (isContact ? modal.open() : refuse(accountId))}
      >
        Refuser
      </button>
      {isContact && (
        <modal.Component
          className="text-left"
          title="Refuser l’accès"
          buttons={[
            { doClosesModal: true, children: "Annuler", type: "button" },
            {
              doClosesModal: false,
              children: "Refuser",
              type: "button",
              disabled: isSaving,
              onClick: async () => {
                if ((await refuse(accountId)) !== null) {
                  modal.close();
                }
              },
            },
          ]}
        >
          <p className="mb-2">
            {accountLabel} est contact de{" "}
            {formatPlural(contactStructures.length, "structure")} :{" "}
            {contactStructures.join(", ")}.
          </p>
          <p className="mb-0">
            Refuser son accès lui retire aussi la lecture de ces structures.
          </p>
        </modal.Component>
      )}
    </>
  );
};

const SAVE_KEY = "account-refuse-save";

type Props = {
  accountId: number;
  accountLabel: string;
  requestKind: AccessRequest["kind"] | null;
  contactStructures: string[];
};
