import Alert from "@codegouvfr/react-dsfr/Alert";
import Button from "@codegouvfr/react-dsfr/Button";
import { FormEvent, PropsWithChildren, ReactElement } from "react";

import { AccountStatus } from "@/types/agent.type";

import { AccountSection } from "./AccountSection";

export const AccountAccessSection = ({
  status,
  accessLabel,
  saveLabel,
  isChanged,
  canSave,
  onSave,
  children,
}: Props): ReactElement => {
  const notice = getNotice(status, accessLabel);
  const isSaveShown = status !== "ACTIVATED" || isChanged;

  const save = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSaveShown && canSave) {
      onSave();
    }
  };

  return (
    <AccountSection title="Accès" icon="fr-icon-lock-unlock-line">
      <form onSubmit={save} noValidate>
        {notice && (
          <Alert small severity="info" className="mb-6" description={notice} />
        )}
        {children}
        {isSaveShown && (
          <div className="flex justify-end mt-8">
            <Button type="submit" disabled={!canSave}>
              {status === "ACTIVATED" ? saveLabel : STATUS_LABELS[status]}
            </Button>
          </div>
        )}
      </form>
    </AccountSection>
  );
};

const getNotice = (
  status: AccountStatus,
  accessLabel: string
): string | null => {
  if (status === "PENDING") {
    return `Ce compte attend une validation : vérifiez ${accessLabel} pour l’activer.`;
  }
  if (status === "DEACTIVATED") {
    return `Ce compte est désactivé. Vérifiez ${accessLabel} pour le réactiver.`;
  }
  return null;
};

const STATUS_LABELS: Record<Exclude<AccountStatus, "ACTIVATED">, string> = {
  PENDING: "Valider le compte",
  DEACTIVATED: "Réactiver le compte",
};

type Props = PropsWithChildren<{
  status: AccountStatus;
  accessLabel: string;
  saveLabel: string;
  isChanged: boolean;
  canSave: boolean;
  onSave: () => void;
}>;
