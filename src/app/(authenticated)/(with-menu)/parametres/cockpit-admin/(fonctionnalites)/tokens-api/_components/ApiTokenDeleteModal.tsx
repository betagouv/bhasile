"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement } from "react";

import { ErrorNotice } from "@/app/components/ErrorNotice";
import { ApiTokenName } from "@/generated/prisma/enums";
import { ApiTokenApiRead } from "@/schemas/api/api-token.schema";

export const ApiTokenDeleteModal = ({
  apiToken,
  isSaving,
  errorMessage,
  onConfirm,
}: Props): ReactElement => {
  const confirm = async (): Promise<void> => {
    if (apiToken && (await onConfirm(apiToken.name))) {
      apiTokenDeleteModal.close();
    }
  };

  return (
    <apiTokenDeleteModal.Component
      title={`Supprimer le token ${apiToken?.label ?? ""}`}
      buttons={[
        { doClosesModal: true, children: "Annuler", type: "button" },
        {
          doClosesModal: false,
          children: "Supprimer",
          type: "button",
          disabled: isSaving,
          onClick: confirm,
        },
      ]}
    >
      <p className="mb-0">
        Les tâches automatiques qui l’utilisent échoueront tant qu’un nouveau
        token n’aura pas été saisi.
      </p>
      {errorMessage && <ErrorNotice message={errorMessage} />}
    </apiTokenDeleteModal.Component>
  );
};

export const apiTokenDeleteModal = createModal({
  id: "api-token-delete-modal",
  isOpenedByDefault: false,
});

type Props = {
  apiToken: ApiTokenApiRead | null;
  isSaving: boolean;
  errorMessage?: string;
  onConfirm: (name: ApiTokenName) => Promise<boolean>;
};
