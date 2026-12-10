import { AccountStatus } from "@/types/agent.type";
import { UnassignedAccountStatus } from "@/types/pending-account.type";

export const UNASSIGNED_STATUS_LABELS: Record<UnassignedAccountStatus, string> =
  {
    PENDING: "En attente",
    DEACTIVATED: "Désactivé",
  };

export const AGENT_STATUS_LABELS: Record<
  Exclude<AccountStatus, "CONTACT">,
  string
> = { ...UNASSIGNED_STATUS_LABELS, ACTIVATED: "Actif" };

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  ...AGENT_STATUS_LABELS,
  CONTACT: "Contact",
};

export const describeAgentAccess = (
  status: AccountStatus,
  perimeter: { name: string } | null
): string =>
  [ACCOUNT_STATUS_LABELS[status], perimeter?.name].filter(Boolean).join(" · ");
