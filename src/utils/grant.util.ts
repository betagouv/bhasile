import { formatPlural } from "@/app/utils/string.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { OperateurGrantApiWrite } from "@/schemas/api/operateur-user.schema";
import { ZoneOption } from "@/types/agent.type";
import {
  OperateurGrantApiRead,
  OperateurUserApiRead,
} from "@/types/operateur-user.type";
import { NATIONAL_ZONE } from "@/utils/perimeter.util";

export const ACCESS_ROLE_LABELS: Record<AccessRole, string> = {
  [AccessRole.LECTEUR]: "Voir",
  [AccessRole.EDITEUR]: "Éditer",
  [AccessRole.ADMIN]: "Administrer",
};

export const ACCESS_ROLE_NAMES: Record<AccessRole, string> = {
  [AccessRole.LECTEUR]: "Lecteur",
  [AccessRole.EDITEUR]: "Éditeur",
  [AccessRole.ADMIN]: "Admin",
};

export const ACCESS_ROLE_ICONS: Record<AccessRole, string> = {
  [AccessRole.LECTEUR]: "fr-icon-eye-line",
  [AccessRole.EDITEUR]: "fr-icon-edit-line",
  [AccessRole.ADMIN]: "fr-icon-user-setting-line",
};

export const GRANT_SCOPE_LABELS: Record<GrantScope, string> = {
  [GrantScope.NATIONAL]: "National",
  [GrantScope.REGION]: "Région",
  [GrantScope.DEPARTEMENT]: "Département",
  [GrantScope.STRUCTURE]: "Structure",
};

export const formatGrantTargets = (
  grants: Pick<OperateurGrantApiRead, "scope" | "targetName">[]
): string => {
  const targets = GRANT_SCOPES_BY_WIDTH.flatMap((scope) => {
    const names = grants
      .filter((grant) => grant.scope === scope)
      .map(({ targetName }) => targetName || "Tout le territoire");
    if (names.length > 1) {
      return [formatPlural(names.length, GRANT_SCOPE_NOUNS[scope])];
    }
    return names;
  });
  return targets.join(", ") || "—";
};

export const getWidestScopeRank = (
  grants: Pick<OperateurGrantApiWrite, "scope">[]
): number | null => {
  const ranks = grants.map(({ scope }) => GRANT_SCOPES_BY_WIDTH.indexOf(scope));
  return ranks.length > 0 ? Math.min(...ranks) : null;
};

const GRANT_SCOPES_BY_WIDTH: GrantScope[] = [
  GrantScope.NATIONAL,
  GrantScope.REGION,
  GrantScope.DEPARTEMENT,
  GrantScope.STRUCTURE,
];

const GRANT_SCOPE_NOUNS: Record<GrantScope, string> = {
  [GrantScope.NATIONAL]: "territoire",
  [GrantScope.REGION]: "région",
  [GrantScope.DEPARTEMENT]: "département",
  [GrantScope.STRUCTURE]: "structure",
};

export const getStrongestRole = (
  grants: Pick<OperateurGrantApiWrite, "role">[]
): AccessRole | null =>
  grants.reduce<AccessRole | null>(
    (strongest, { role }) =>
      strongest === null || ROLE_RANKS[role] > ROLE_RANKS[strongest]
        ? role
        : strongest,
    null
  );

export const formatRoles = (
  grants: Pick<OperateurGrantApiWrite, "role">[]
): string =>
  [...new Set(grants.map(({ role }) => role))]
    .sort(
      (firstRole, secondRole) => ROLE_RANKS[secondRole] - ROLE_RANKS[firstRole]
    )
    .map((role) => ACCESS_ROLE_NAMES[role])
    .join(", ") || "—";

export const getAllGrants = ({
  contactGrants,
  grants,
}: Pick<
  OperateurUserApiRead,
  "contactGrants" | "grants"
>): OperateurGrantApiRead[] => [...contactGrants, ...grants];

export const canRevertToContact = ({
  status,
  contactGrants,
}: Pick<OperateurUserApiRead, "status" | "contactGrants">): boolean =>
  contactGrants.length > 0 && status !== "PENDING";

export const getGrantTargetKey = (grant: OperateurGrantApiWrite): string => {
  switch (grant.scope) {
    case GrantScope.NATIONAL:
      return GrantScope.NATIONAL;
    case GrantScope.REGION:
      return `${grant.scope}:${grant.regionId}`;
    case GrantScope.DEPARTEMENT:
      return `${grant.scope}:${grant.departementNumero}`;
    case GrantScope.STRUCTURE:
      return `${grant.scope}:${grant.structureId}`;
  }
};

export const describeGrantZone = ({
  scope,
  targetName,
}: {
  scope: GrantScope;
  targetName: string;
}): { prefix: string; name: string } => {
  if (scope === GrantScope.REGION) {
    return { prefix: "de la région", name: targetName };
  }
  if (scope === GrantScope.DEPARTEMENT) {
    return { prefix: "du département", name: targetName };
  }
  return NATIONAL_ZONE;
};

export const buildGrantZoneResolver = (
  zones: ZoneOption[],
  structures: { id: number; departementAdministratif: string }[]
): GrantZoneResolver => ({
  getRegionDepartements: (regionId) =>
    zones.find(
      (zone) => zone.scope === GrantScope.REGION && zone.id === String(regionId)
    )?.departementNumeros ?? [],
  getStructureDepartement: (structureId) =>
    structures.find(({ id }) => id === structureId)?.departementAdministratif ??
    null,
});

export const findGrantConflict = (
  grants: OperateurGrantApiWrite[],
  zones: GrantZoneResolver
): GrantConflict | null => {
  for (const [index, grant] of grants.entries()) {
    const others = grants.filter((_, otherIndex) => otherIndex !== index);
    if (
      others.some(
        (other) => getGrantTargetKey(other) === getGrantTargetKey(grant)
      )
    ) {
      return { index, message: DUPLICATE_MESSAGE };
    }
    if (
      others.some(
        (other) =>
          ROLE_RANKS[other.role] >= ROLE_RANKS[grant.role] &&
          encloses(other, grant, zones)
      )
    ) {
      return { index, message: COVERED_MESSAGE };
    }
  }
  return null;
};

export const shouldSuggestNationalGrant = (
  grants: OperateurGrantApiWrite[],
  structureIds: number[],
  zones: GrantZoneResolver
): boolean =>
  structureIds.length > 0 &&
  !grants.some(({ scope }) => scope === GrantScope.NATIONAL) &&
  structureIds.every((structureId) => {
    const structureGrant: OperateurGrantApiWrite = {
      scope: GrantScope.STRUCTURE,
      role: AccessRole.LECTEUR,
      structureId,
    };
    return grants.some(
      (grant) =>
        getGrantTargetKey(grant) === getGrantTargetKey(structureGrant) ||
        encloses(grant, structureGrant, zones)
    );
  });

const encloses = (
  outer: OperateurGrantApiWrite,
  inner: OperateurGrantApiWrite,
  zones: GrantZoneResolver
): boolean => {
  const innerDepartement = getGrantDepartement(inner, zones);
  switch (outer.scope) {
    case GrantScope.NATIONAL:
      return inner.scope !== GrantScope.NATIONAL;
    case GrantScope.REGION:
      return (
        innerDepartement !== null &&
        zones.getRegionDepartements(outer.regionId).includes(innerDepartement)
      );
    case GrantScope.DEPARTEMENT:
      return (
        inner.scope === GrantScope.STRUCTURE &&
        innerDepartement === outer.departementNumero
      );
    case GrantScope.STRUCTURE:
      return false;
  }
};

const getGrantDepartement = (
  grant: OperateurGrantApiWrite,
  zones: GrantZoneResolver
): string | null => {
  if (grant.scope === GrantScope.DEPARTEMENT) {
    return grant.departementNumero;
  }
  if (grant.scope === GrantScope.STRUCTURE) {
    return zones.getStructureDepartement(grant.structureId);
  }
  return null;
};

export const ROLE_RANKS: Record<AccessRole, number> = {
  [AccessRole.LECTEUR]: 0,
  [AccessRole.EDITEUR]: 1,
  [AccessRole.ADMIN]: 2,
};

const DUPLICATE_MESSAGE = "Deux accès portent sur la même cible.";

const COVERED_MESSAGE =
  "Cet accès est déjà couvert par un droit égal ou supérieur sur une zone plus large.";

export type GrantZoneResolver = {
  getRegionDepartements: (regionId: number) => string[];
  getStructureDepartement: (structureId: number) => string | null;
};

export type GrantConflict = {
  index: number;
  message: string;
};
