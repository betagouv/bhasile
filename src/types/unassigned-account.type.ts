import { AccountStatus } from "@/types/agent.type";
import { UnassignedAccountColumn } from "@/types/ListColumn";

export type UnassignedAccountApiRead = {
  id: number;
  email: string;
  name: string | null;
  status: AccountStatus;
  contactStructures: string[];
  lastConnection: string | null;
};

export type UnassignedAccountsQuery = {
  page: number;
  search: string | null;
  status: AccountStatus | null;
  column: UnassignedAccountColumn | null;
  direction: "asc" | "desc" | null;
};

export type UnassignedAccountsList = {
  accounts: UnassignedAccountApiRead[];
  totalAccounts: number;
  statusCounts: Record<AccountStatus, number>;
};

export type UnassignedAccountStatus = Exclude<AccountStatus, "ACTIVATED">;
