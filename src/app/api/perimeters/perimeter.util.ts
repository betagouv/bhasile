import { GrantScope } from "@/generated/prisma/enums";
import { PerimeterApiRead } from "@/types/agent.type";
import { toZoneKey } from "@/utils/perimeter.util";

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
      zoneLabel: `${grant.departementNumero} – ${grant.departement?.name ?? ""}`,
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
  return {
    id,
    name,
    scope: GrantScope.NATIONAL,
    zoneKey: null,
    zoneLabel: "National",
    zoneName: null,
  };
};

export const getPerimeterDepartementNumeros = ({
  grants,
}: PerimeterDbRead): string[] | undefined => {
  if (grants.length === 0 || grants.some(isNationalGrant)) {
    return undefined;
  }
  return grants.flatMap((grant) =>
    grant.scope === GrantScope.REGION
      ? (grant.region?.departements.map(({ numero }) => numero) ?? [])
      : [grant.departementNumero].filter((numero) => numero !== null)
  );
};

const isNationalGrant = ({ scope }: { scope: GrantScope }): boolean =>
  scope === GrantScope.NATIONAL;
