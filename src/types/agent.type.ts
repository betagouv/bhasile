import { GrantScope } from "@/generated/prisma/enums";

export type AccountStatus = "PENDING" | "ACTIVATED" | "DEACTIVATED";

export type AgentApiRead = {
  id: number;
  email: string;
  name: string | null;
  status: AccountStatus;
  perimeter: { id: number; name: string } | null;
  lastConnection: string | null;
};

export type PerimeterApiRead = {
  id: number;
  name: string;
  zoneKey: string | null;
  zoneLabel: string;
};

export type ZoneOption = {
  scope: typeof GrantScope.DEPARTEMENT | typeof GrantScope.REGION;
  id: string;
  name: string;
};
