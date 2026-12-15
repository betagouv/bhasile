import { GrantScope } from "@/generated/prisma/enums";
import { AgentColumn } from "@/types/ListColumn";

export const ACCOUNT_STATUSES = [
  "PENDING",
  "ACTIVATED",
  "CONTACT",
  "DEACTIVATED",
] as const;

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export type AgentApiRead = {
  id: number;
  email: string;
  name: string | null;
  status: AccountStatus;
  perimeter: PerimeterApiRead | null;
  lastConnection: string | null;
};

export type PerimeterScope =
  | typeof GrantScope.DEPARTEMENT
  | typeof GrantScope.REGION
  | typeof GrantScope.NATIONAL;

export type PerimeterApiRead = {
  id: number;
  name: string;
  scope: PerimeterScope | null;
  zoneKey: string | null;
  zoneLabel: string;
  zoneName: string | null;
};

export type ZoneOption = {
  scope: typeof GrantScope.DEPARTEMENT | typeof GrantScope.REGION;
  id: string;
  name: string;
  departementNumeros?: string[];
};

export type AgentsQuery = {
  page: number;
  search: string | null;
  status: AccountStatus | null;
  departements: string | null;
  column: AgentColumn | null;
  direction: "asc" | "desc" | null;
};

export type AgentsList = {
  agents: AgentApiRead[];
  totalAgents: number;
  statusCounts: Record<AccountStatus, number>;
};
