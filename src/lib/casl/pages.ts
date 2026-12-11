import { SessionUser } from "@/types/global";
import { matchesPath } from "@/utils/path.util";

import { canAccessCockpitAdmin, canManageAgents } from "./admin.ability";
import { canAbilityUpdateSomeCpom } from "./cpom.ability";
import { canUpdateOperateur } from "./operateur.ability";
import { defineAbilityFor, isAgent, isOperateurUser } from "./rules";
import { canAbilityUpdateSomeStructure } from "./structure.ability";

export const commonPages = ["/structures"];

export const operateurPages = ["/cpoms", "/statistiques"];

export const agentOnlyPages = ["/", "/ressources"];

export const COCKPIT_ADMIN_PAGE = "/parametres/cockpit-admin";
const CPOM_EDITION_PATH = /^\/cpoms\/(ajout|[^/]+\/(ajout|modification))(\/|$)/;

export const ACCESS_MANAGEMENT_PAGE = "/parametres/acces";

export const OPERATEUR_ACCESS_PAGE = `${ACCESS_MANAGEMENT_PAGE}/operateurs`;

export const PENDING_ACCOUNTS_PAGE = `${ACCESS_MANAGEMENT_PAGE}/en-attente`;

export const canAccessPage = (
  user: SessionUser | undefined,
  pathname: string
): boolean => {
  if (!user) {
    return false;
  }

  if (matchesPath(pathname, COCKPIT_ADMIN_PAGE)) {
    return canAccessCockpitAdmin(user);
  }

  if (matchesPath(pathname, ACCESS_MANAGEMENT_PAGE)) {
    return canManageAgents(user);
  }

  if (matchesPath(pathname, "/structures/transformation")) {
    return canAbilityUpdateSomeStructure(defineAbilityFor(user));
  }

  if (CPOM_EDITION_PATH.test(pathname)) {
    return canAbilityUpdateSomeCpom(defineAbilityFor(user));
  }

  const isUserAgent = isAgent(user);

  if (commonPages.some((base) => matchesPath(pathname, base))) {
    return true;
  }

  if (operateurPages.some((base) => matchesPath(pathname, base))) {
    return isUserAgent || isOperateurUser(user);
  }

  if (agentOnlyPages.some((base) => matchesPath(pathname, base))) {
    return isUserAgent;
  }

  if (matchesPath(pathname, "/operateurs")) {
    if (!isUserAgent) {
      return isOperateurUser(user) && canAccessOwnOperateurPage(user, pathname);
    }
    return true;
  }

  return false;
};

const canAccessOwnOperateurPage = (
  user: SessionUser & { operateurId: number },
  pathname: string
): boolean => {
  const operateurPage = `/operateurs/${user.operateurId}`;
  if (pathname === operateurPage) {
    return true;
  }
  return (
    matchesPath(pathname, `${operateurPage}/modification`) &&
    canUpdateOperateur(user, user.operateurId)
  );
};
