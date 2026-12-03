"use client";

import Alert from "@codegouvfr/react-dsfr/Alert";
import Button from "@codegouvfr/react-dsfr/Button";
import Input from "@codegouvfr/react-dsfr/Input";
import { FormEvent, ReactElement, useState } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { formatDate } from "@/app/utils/date.util";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useAgentPerimeter } from "@/hooks/useAgentPerimeter";
import { useAgents } from "@/hooks/useAgents";
import { useModalTarget } from "@/hooks/useModalTarget";
import {
  AccountStatus,
  AgentApiRead,
  PerimeterApiRead,
  ZoneOption,
} from "@/types/agent.type";
import { FetchState } from "@/types/fetch-state.type";

import { AccessFields } from "./AccessFields";
import { AccountSection } from "./AccountSection";
import {
  AgentDeactivateModal,
  agentDeactivateModal,
} from "./AgentDeactivateModal";
import {
  PerimeterCreateModal,
  perimeterCreateModal,
} from "./PerimeterCreateModal";

export const AccountDetail = ({
  agent,
  perimeters,
  zones,
}: Props): ReactElement => {
  const { updateAgentAccess } = useAgents();
  const { getFetchState } = useFetchState();
  const { mutate: saveAccess } = useSaveMutation(
    ACCOUNT_SAVE_KEY,
    updateAgentAccess
  );
  const deactivateModal = useModalTarget<AgentApiRead>(agentDeactivateModal);
  const [perimeterId, setPerimeterId] = useState(agent.perimeter?.id);
  const access = useAgentPerimeter({
    perimeters,
    zones,
    perimeterId,
    onChange: setPerimeterId,
    modal: perimeterCreateModal,
  });
  const isSaving = getFetchState(ACCOUNT_SAVE_KEY) === FetchState.LOADING;
  const action = ACCESS_ACTIONS[agent.status];
  const isUnchanged =
    agent.status === "ACTIVATED" && perimeterId === agent.perimeter?.id;

  const saveSelectedPerimeter = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (perimeterId && !isUnchanged) {
      saveAccess(agent.id, { status: "ACTIVATED", perimeterId });
    }
  };

  return (
    <>
      <AccountSection title="Accès" icon="fr-icon-lock-unlock-line">
        <form onSubmit={saveSelectedPerimeter}>
          {action.notice && (
            <Alert
              small
              severity="info"
              className="mb-6"
              description={action.notice}
            />
          )}
          <AccessFields
            access={access}
            perimeterId={perimeterId}
            onChange={setPerimeterId}
          />
          {!isUnchanged && (
            <div className="flex justify-end mt-8">
              <Button type="submit" disabled={isSaving || !perimeterId}>
                {action.label}
              </Button>
            </div>
          )}
        </form>
      </AccountSection>

      <AccountSection title="Compte" icon="fr-icon-user-line">
        <h3 className="fr-h6 text-title-blue-france">Informations</h3>
        <Input
          label="Adresse email"
          className="max-w-md"
          disabled
          iconId="fr-icon-lock-line"
          nativeInputProps={{ value: agent.email, readOnly: true }}
        />
        <p className="text-mention-grey text-sm mb-0">
          {agent.lastConnection
            ? `Dernière connexion : ${formatDate(agent.lastConnection)}`
            : "Jamais connecté"}
        </p>
        {agent.status === "ACTIVATED" && (
          <>
            <hr className="mt-8" />
            <h3 className="fr-h6 text-title-blue-france">
              Désactivation du compte
            </h3>
            <button
              type="button"
              className="fr-link fr-icon-close-circle-fill fr-link--icon-left text-default-error"
              onClick={() => deactivateModal.open(agent)}
            >
              Désactiver le compte de Bhasile
            </button>
          </>
        )}
      </AccountSection>

      {access.perimeterModal && (
        <PerimeterCreateModal {...access.perimeterModal} />
      )}
      <AgentDeactivateModal
        agent={deactivateModal.target}
        isSaving={isSaving}
        onConfirm={async (agentId) =>
          (await saveAccess(agentId, { status: "DEACTIVATED" })) !== null
        }
      />
    </>
  );
};

const ACCESS_ACTIONS: Record<
  AccountStatus,
  { label: string; notice?: string }
> = {
  PENDING: {
    label: "Valider le compte",
    notice:
      "Ce compte attend une validation : choisissez son entité de rattachement pour l’activer.",
  },
  ACTIVATED: { label: "Enregistrer" },
  DEACTIVATED: {
    label: "Réactiver le compte",
    notice:
      "Ce compte est désactivé. Confirmez son entité de rattachement pour le réactiver.",
  },
};

const ACCOUNT_SAVE_KEY = "account-save";

type Props = {
  agent: AgentApiRead;
  perimeters: PerimeterApiRead[];
  zones: ZoneOption[];
};
