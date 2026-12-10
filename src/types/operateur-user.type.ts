import { OperateurGrantApiWrite } from "@/schemas/api/operateur-user.schema";
import { AccountStatus } from "@/types/agent.type";
import { OperateurUserColumn } from "@/types/ListColumn";

export type OperateurGrantApiRead = OperateurGrantApiWrite & {
  targetName: string;
};

export type OperateurUserApiRead = {
  id: number;
  email: string;
  name: string | null;
  status: AccountStatus;
  operateur: { id: number; name: string };
  grants: OperateurGrantApiRead[];
  contactGrants: OperateurGrantApiRead[];
  departementNumeros: string[] | null;
  lastConnection: string | null;
};

export type OperateurUsersQuery = {
  page: number;
  search: string | null;
  status: AccountStatus | null;
  departements: string | null;
  operateurs: string | null;
  column: OperateurUserColumn | null;
  direction: "asc" | "desc" | null;
};

export type OperateurUsersList = {
  operateurUsers: OperateurUserApiRead[];
  totalOperateurUsers: number;
  statusCounts: Record<AccountStatus, number>;
};

export type ContactStructure = {
  id: number;
  codeBhasile: string;
  departementAdministratif: string;
  operateur: { id: number; name: string } | null;
};
