import { AccountStatus } from "@/types/agent.type";
import { PendingAccountColumn } from "@/types/ListColumn";

export type PendingAccountApiRead = {
  id: number;
  email: string;
  name: string | null;
  status: AccountStatus;
  request: AccessRequest | null;
  contactStructures: string[];
  lastConnection: string | null;
};

export type PendingAccountsQuery = {
  page: number;
  search: string | null;
  status: AccountStatus | null;
  column: PendingAccountColumn | null;
  direction: "asc" | "desc" | null;
};

export type PendingAccountsList = {
  accounts: PendingAccountApiRead[];
  totalAccounts: number;
  statusCounts: Record<AccountStatus, number>;
};

export type AccessRequest = {
  kind: "agent" | "operateur";
  targetName: string;
};

export type UnassignedAccountStatus = Exclude<AccountStatus, "ACTIVATED">;
