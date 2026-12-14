"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement } from "react";

import { ApiTokenName } from "@/generated/prisma/enums";
import { ApiTokenApiRead } from "@/schemas/api/api-token.schema";

export const ApiTokenDeleteModal = ({
  apiToken,
  isSaving,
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
        Les tâches automatiques utiliseront de nouveau la variable
        d’environnement, si elle est définie.
      </p>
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
  onConfirm: (name: ApiTokenName) => Promise<boolean>;
};
