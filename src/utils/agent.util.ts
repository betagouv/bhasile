import { AccountStatus } from "@/types/agent.type";
import { UnassignedAccountStatus } from "@/types/unassigned-account.type";

export const AGENT_STATUS_LABELS: Record<AccountStatus, string> = {
  PENDING: "En attente",
  ACTIVATED: "Actif",
  DEACTIVATED: "Désactivé",
};

export const UNASSIGNED_STATUS_LABELS: Record<UnassignedAccountStatus, string> =
  {
    PENDING: "En attente",
    DEACTIVATED: "Refusé",
  };

export const describeAgentAccess = (
  status: AccountStatus,
  perimeter: { name: string } | null
): string =>
  [AGENT_STATUS_LABELS[status], perimeter?.name].filter(Boolean).join(" · ");
