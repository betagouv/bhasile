import { normalizeWords } from "@/app/utils/string.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { isManageableAccount } from "@/lib/casl/admin.ability";
import { ACCOUNT_STATUSES, AccountStatus } from "@/types/agent.type";
import { SessionGrant } from "@/types/global";

import { GrantDb, PerimeterDb, UserWithGrants } from "./user.db.type";

export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

export const getAccountStatus = (user: {
  isActivated: boolean;
  deactivatedAt: Date | null;
}): AccountStatus => {
  if (user.isActivated) {
    return "ACTIVATED";
  }
  return user.deactivatedAt ? "DEACTIVATED" : "PENDING";
};

export const matchesAccountSearch = (
  { email, name }: { email: string; name: string | null },
  search: string | null
): boolean =>
  normalizeWords(`${email} ${name ?? ""}`).includes(
    normalizeWords(search ?? "")
  );

export const countByStatus = (
  accounts: { status: AccountStatus }[]
): Record<AccountStatus, number> =>
  Object.fromEntries(
    ACCOUNT_STATUSES.map((value) => [
      value,
      accounts.filter(({ status }) => status === value).length,
    ])
  ) as Record<AccountStatus, number>;

export const isUnassignedAccount = (account: {
  isSuperAdmin: boolean;
  operateurId: number | null;
  perimeterId: number | null;
  isActivated: boolean;
  deactivatedAt: Date | null;
}): boolean =>
  isManageableAccount(account) &&
  account.operateurId === null &&
  account.perimeterId === null &&
  getAccountStatus(account) === "PENDING";

export const isAgentUser = (
  user: Pick<UserWithGrants, "isSuperAdmin" | "operateurId" | "perimeter">
): boolean =>
  user.isSuperAdmin || (user.perimeter !== null && user.operateurId === null);

export const getAssignedGrants = (
  user: Pick<
    UserWithGrants,
    "isActivated" | "operateurId" | "perimeter" | "grants"
  >
): GrantDb[] => {
  if (!user.isActivated) {
    return [];
  }
  if (user.operateurId !== null) {
    return user.grants;
  }
  return user.perimeter ? getPerimeterGrants(user.perimeter) : [];
};

export const getPerimeterGrants = (perimeter: PerimeterDb): GrantDb[] => [
  {
    role: AccessRole.LECTEUR,
    scope: GrantScope.NATIONAL,
    region: null,
    departement: null,
    structure: null,
  },
  ...perimeter.grants,
];

export const toContactGrant = (structureId: number): SessionGrant => ({
  role: AccessRole.LECTEUR,
  isNational: false,
  departementNumeros: [],
  regionIds: [],
  structureIds: [structureId],
});

export const toSessionGrant = (grant: GrantDb): SessionGrant => ({
  role: grant.role,
  isNational: grant.scope === GrantScope.NATIONAL,
  departementNumeros: getDepartementNumeros(grant),
  regionIds: getRegionIds(grant),
  structureIds:
    grant.scope === GrantScope.STRUCTURE && grant.structure
      ? [grant.structure.id]
      : [],
});

const getDepartementNumeros = (grant: GrantDb): string[] => {
  if (grant.scope === GrantScope.REGION) {
    return grant.region?.departements.map(({ numero }) => numero) ?? [];
  }
  if (grant.scope === GrantScope.DEPARTEMENT && grant.departement) {
    return [grant.departement.numero];
  }
  return [];
};

const getRegionIds = (grant: GrantDb): number[] => {
  if (grant.scope === GrantScope.REGION && grant.region) {
    return [grant.region.id];
  }
  if (grant.scope === GrantScope.DEPARTEMENT && grant.departement?.regionId) {
    return [grant.departement.regionId];
  }
  return [];
};
