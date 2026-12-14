import { AccountStatus } from "@/types/agent.type";
import { PendingAccountColumn } from "@/types/ListColumn";

export type PendingAccountApiRead = {
  id: number;
  email: string;
  name: string | null;
  status: AccountStatus;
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

export type AttachableAccount = {
  id: number;
  status: UnassignedAccountStatus | "CONTACT";
};

export type UnassignedAccountStatus = Exclude<
  AccountStatus,
  "ACTIVATED" | "CONTACT"
>;
