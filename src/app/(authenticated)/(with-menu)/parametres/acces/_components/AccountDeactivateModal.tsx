"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement } from "react";

export const AccountDeactivateModal = ({
  account,
  isSaving,
  onConfirm,
}: Props): ReactElement => {
  const confirm = async (): Promise<void> => {
    if (account && (await onConfirm(account.id))) {
      accountDeactivateModal.close();
    }
  };

  return (
    <accountDeactivateModal.Component
      title="Désactiver le compte"
      buttons={[
        { doClosesModal: true, children: "Annuler", type: "button" },
        {
          doClosesModal: false,
          children: "Désactiver",
          type: "button",
          disabled: isSaving,
          onClick: confirm,
        },
      ]}
    >
      <p className="mb-2">
        La personne perd immédiatement l’accès à Bhasile. Ses accès sont
        conservés : le compte pourra être réactivé.
      </p>
      {account && (
        <p className="font-bold mb-0">{account.name ?? account.email}</p>
      )}
    </accountDeactivateModal.Component>
  );
};

export const accountDeactivateModal = createModal({
  id: "account-deactivate-modal",
  isOpenedByDefault: false,
});

type Props = {
  account: { id: number; name: string | null; email: string } | null;
  isSaving: boolean;
  onConfirm: (accountId: number) => Promise<boolean>;
};
