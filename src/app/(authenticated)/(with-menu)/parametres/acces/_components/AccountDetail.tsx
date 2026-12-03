"use client";

import { ReactElement, useState } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { useAgentPerimeter } from "@/hooks/useAgentPerimeter";
import { useAgents } from "@/hooks/useAgents";
import { AgentApiRead, PerimeterApiRead, ZoneOption } from "@/types/agent.type";
import { FetchState } from "@/types/fetch-state.type";

import { AccessFields } from "./AccessFields";
import { AccountAccessSection } from "./AccountAccessSection";
import { AccountInfoSection } from "./AccountInfoSection";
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
  const { mutate: saveAccess } = useSaveMutation(SAVE_KEY, updateAgentAccess);
  const [perimeterId, setPerimeterId] = useState(agent.perimeter?.id);
  const access = useAgentPerimeter({
    perimeters,
    zones,
    perimeterId,
    onChange: setPerimeterId,
    modal: perimeterCreateModal,
  });
  const isSaving = getFetchState(SAVE_KEY) === FetchState.LOADING;

  return (
    <>
      <AccountAccessSection
        status={agent.status}
        accessLabel="son entité de rattachement"
        saveLabel="Enregistrer"
        isChanged={perimeterId !== agent.perimeter?.id}
        canSave={!isSaving && Boolean(perimeterId)}
        onSave={() =>
          perimeterId &&
          saveAccess(agent.id, { status: "ACTIVATED", perimeterId })
        }
      >
        <AccessFields
          access={access}
          perimeterId={perimeterId}
          onChange={setPerimeterId}
        />
      </AccountAccessSection>
      {access.perimeterModal && (
        <PerimeterCreateModal {...access.perimeterModal} />
      )}
      <AccountInfoSection
        account={agent}
        isSaving={isSaving}
        onDeactivate={async (id) =>
          (await saveAccess(id, { status: "DEACTIVATED" })) !== null
        }
      />
    </>
  );
};

const SAVE_KEY = "account-save";

type Props = {
  agent: AgentApiRead;
  perimeters: PerimeterApiRead[];
  zones: ZoneOption[];
};
