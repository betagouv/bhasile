import { DomainError } from "@/app/utils/domain-error.util";
import type { Prisma } from "@/generated/prisma/client";
import { SessionPermissions } from "@/types/global";

import { defineAbilityFor } from "./rules";

export const canAccessCockpitAdmin = (user?: SessionPermissions): boolean =>
  defineAbilityFor(user).can("manage", "CockpitAdmin");

export const canManageAgents = (user?: SessionPermissions): boolean =>
  defineAbilityFor(user).can("manage", "User");

export const canManageApiTokens = (user?: SessionPermissions): boolean =>
  defineAbilityFor(user).can("manage", "ApiToken");

export const manageableAccountWhere = {
  isSuperAdmin: false,
} satisfies Prisma.UserWhereInput;

export const isManageableAccount = (account: {
  isSuperAdmin: boolean;
}): boolean => !account.isSuperAdmin;

export const assertCockpitAdminAccess = (user?: SessionPermissions): void =>
  assertAllowed(user, canAccessCockpitAdmin);

export const assertAgentsManagementAccess = (user?: SessionPermissions): void =>
  assertAllowed(user, canManageAgents);

export const assertApiTokenAccess = (user?: SessionPermissions): void =>
  assertAllowed(user, canManageApiTokens);

const assertAllowed = (
  user: SessionPermissions | undefined,
  isAllowed: (user: SessionPermissions) => boolean
): void => {
  if (!user) {
    throw new DomainError("Non authentifié", 401);
  }
  if (!isAllowed(user)) {
    throw new DomainError("Droits insuffisants", 403);
  }
};
