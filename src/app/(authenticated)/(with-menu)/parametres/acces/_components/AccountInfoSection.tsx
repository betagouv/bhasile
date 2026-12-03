"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { PropsWithChildren, ReactElement } from "react";

import { formatDate } from "@/app/utils/date.util";
import { useModalTarget } from "@/hooks/useModalTarget";
import { AccountStatus } from "@/types/agent.type";

import {
  AccountDeactivateModal,
  accountDeactivateModal,
} from "./AccountDeactivateModal";
import { AccountSection } from "./AccountSection";

export const AccountInfoSection = ({
  account,
  isSaving,
  onDeactivate,
  children,
}: Props): ReactElement => {
  const deactivateModal = useModalTarget<Account>(accountDeactivateModal);

  return (
    <AccountSection title="Compte" icon="fr-icon-user-line">
      <h3 className="fr-h6 text-title-blue-france">Informations</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
        <Input
          label="Adresse email"
          iconId="fr-icon-lock-line"
          nativeInputProps={{ value: account.email, readOnly: true }}
        />
        {children}
      </div>
      <p className="text-mention-grey text-sm mt-4 mb-0">
        {account.lastConnection
          ? `Dernière connexion : ${formatDate(account.lastConnection)}`
          : "Jamais connecté"}
      </p>
      {account.status !== "DEACTIVATED" && (
        <>
          <hr className="mt-8" />
          <h3 className="fr-h6 text-title-blue-france">
            Désactivation du compte
          </h3>
          <button
            type="button"
            className="fr-link fr-icon-close-circle-fill fr-link--icon-left text-default-error"
            onClick={() => deactivateModal.open(account)}
          >
            Désactiver le compte de Bhasile
          </button>
        </>
      )}
      <AccountDeactivateModal
        account={deactivateModal.target}
        isSaving={isSaving}
        onConfirm={onDeactivate}
      />
    </AccountSection>
  );
};

type Account = {
  id: number;
  name: string | null;
  email: string;
  status: AccountStatus;
  lastConnection: string | null;
};

type Props = PropsWithChildren<{
  account: Account;
  isSaving: boolean;
  onDeactivate: (accountId: number) => Promise<boolean>;
}>;
