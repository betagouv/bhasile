import { GrantScope } from "@/generated/prisma/enums";
import { PerimeterApiRead } from "@/types/agent.type";
import {
  formatZoneLabel,
  NO_ZONE_LABEL,
  toZoneKey,
} from "@/utils/perimeter.util";

import { PerimeterDbRead } from "./perimeter.db.type";

export const toPerimeterApiRead = ({
  id,
  name,
  grants,
}: PerimeterDbRead): PerimeterApiRead => {
  const [grant] = grants;
  if (grant?.scope === GrantScope.DEPARTEMENT && grant.departementNumero) {
    return {
      id,
      name,
      scope: GrantScope.DEPARTEMENT,
      zoneKey: toZoneKey(grant.scope, grant.departementNumero),
      zoneLabel: formatZoneLabel(
        grant.scope,
        grant.departementNumero,
        grant.departement?.name ?? ""
      ),
      zoneName: grant.departement?.name ?? grant.departementNumero,
    };
  }
  if (grant?.scope === GrantScope.REGION && grant.regionId) {
    return {
      id,
      name,
      scope: GrantScope.REGION,
      zoneKey: toZoneKey(grant.scope, grant.regionId),
      zoneLabel: grant.region?.name ?? "",
      zoneName: grant.region?.name ?? null,
    };
  }
  if (grants.length === 0) {
    return {
      id,
      name,
      scope: GrantScope.NATIONAL,
      zoneKey: null,
      zoneLabel: "National",
      zoneName: null,
    };
  }
  return {
    id,
    name,
    scope: null,
    zoneKey: null,
    zoneLabel: NO_ZONE_LABEL,
    zoneName: null,
  };
};

export const getPerimeterDepartementNumeros = (
  perimeter: PerimeterDbRead | null
): string[] | undefined => {
  if (!perimeter || perimeter.grants.length === 0) {
    return undefined;
  }
  return perimeter.grants.flatMap((grant) => {
    if (grant.scope === GrantScope.REGION) {
      return grant.region?.departements.map(({ numero }) => numero) ?? [];
    }
    if (grant.scope === GrantScope.DEPARTEMENT && grant.departementNumero) {
      return [grant.departementNumero];
    }
    return [];
  });
};
