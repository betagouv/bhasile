import { getAccountStatus } from "@/app/api/users/user.util";
import { SortKind, SortValue } from "@/app/utils/list.util";
import { GrantScope } from "@/generated/prisma/enums";
import { ACCOUNT_STATUSES, AccountStatus } from "@/types/agent.type";
import { OperateurUserColumn } from "@/types/ListColumn";
import {
  OperateurGrantApiRead,
  OperateurUserApiRead,
} from "@/types/operateur-user.type";
import { AGENT_STATUS_LABELS } from "@/utils/agent.util";
import {
  ACCESS_ROLE_LABELS,
  formatGrantTargets,
  getStrongestRole,
  getWidestScopeRank,
  ROLE_RANKS,
} from "@/utils/grant.util";

import {
  OperateurGrantDbRead,
  OperateurUserDbRead,
} from "./operateur-user.db.type";

export const toOperateurUserApiRead = (
  user: OperateurUserDbRead
): OperateurUserApiRead => ({
  id: user.id,
  email: user.email,
  name: user.name,
  status: getAccountStatus(user),
  operateur: user.operateur ?? { id: 0, name: "" },
  grants: user.grants.flatMap(toOperateurGrantApiRead),
  departementNumeros: getGrantsDepartementNumeros(user.grants),
  lastConnection: user.lastConnection?.toISOString() ?? null,
});

export const describeOperateurAccess = (
  status: AccountStatus,
  { operateur, grants }: Pick<OperateurUserApiRead, "operateur" | "grants">
): string =>
  [
    AGENT_STATUS_LABELS[status],
    operateur.name,
    grants
      .map(
        ({ role, targetName }) =>
          `${ACCESS_ROLE_LABELS[role]} ${targetName || "tout le territoire"}`
      )
      .join(", "),
  ]
    .filter(Boolean)
    .join(" · ");

export const sortValueForOperateurUserColumn = (
  user: OperateurUserApiRead,
  column: OperateurUserColumn | null
): { value: SortValue; kind: SortKind } => {
  switch (column) {
    case "name":
      return { value: user.name, kind: "text" };
    case "email":
      return { value: user.email, kind: "text" };
    case "operateur":
      return { value: user.operateur.name, kind: "text" };
    case "role":
      return { value: getRoleSortKey(user), kind: "number" };
    case "acces":
      return { value: getAccessSortKey(user), kind: "text" };
    default:
      return {
        value: `${ACCOUNT_STATUSES.indexOf(user.status)}${user.operateur.name}`,
        kind: "text",
      };
  }
};

const getAccessSortKey = ({ grants }: OperateurUserApiRead): string =>
  `${getWidestScopeRank(grants) ?? NO_GRANT_RANK}${formatGrantTargets(grants)}`;

const NO_GRANT_RANK = 9;

const getRoleSortKey = ({ grants }: OperateurUserApiRead): number | null => {
  const role = getStrongestRole(grants);
  return role ? ROLE_RANKS[role] : null;
};

const toOperateurGrantApiRead = (
  grant: OperateurGrantDbRead
): OperateurGrantApiRead[] => {
  const { role } = grant;
  switch (grant.scope) {
    case GrantScope.NATIONAL:
      return [{ scope: GrantScope.NATIONAL, role, targetName: "" }];
    case GrantScope.REGION:
      return grant.regionId
        ? [
            {
              scope: GrantScope.REGION,
              role,
              regionId: grant.regionId,
              targetName: grant.region?.name ?? "",
            },
          ]
        : [];
    case GrantScope.DEPARTEMENT:
      return grant.departementNumero
        ? [
            {
              scope: GrantScope.DEPARTEMENT,
              role,
              departementNumero: grant.departementNumero,
              targetName: grant.departement?.name ?? grant.departementNumero,
            },
          ]
        : [];
    case GrantScope.STRUCTURE:
      return grant.structureId
        ? [
            {
              scope: GrantScope.STRUCTURE,
              role,
              structureId: grant.structureId,
              targetName: grant.structure?.codeBhasile ?? "",
            },
          ]
        : [];
  }
};

const getGrantsDepartementNumeros = (
  grants: OperateurGrantDbRead[]
): string[] | null => {
  if (grants.some(({ scope }) => scope === GrantScope.NATIONAL)) {
    return null;
  }
  const numeros = grants.flatMap((grant) => {
    switch (grant.scope) {
      case GrantScope.REGION:
        return grant.region?.departements.map(({ numero }) => numero) ?? [];
      case GrantScope.DEPARTEMENT:
        return grant.departementNumero ? [grant.departementNumero] : [];
      case GrantScope.STRUCTURE:
        return grant.structure
          ? [grant.structure.departementAdministratif]
          : [];
      default:
        return [];
    }
  });
  return [...new Set(numeros)].sort((first, second) =>
    first.localeCompare(second, "fr", { numeric: true })
  );
};
