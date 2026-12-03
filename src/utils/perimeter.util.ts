import { GrantScope } from "@/generated/prisma/enums";
import { PerimeterFormValues } from "@/schemas/forms/base/perimeter.schema";
import {
  PerimeterApiRead,
  PerimeterScope,
  ZoneOption,
} from "@/types/agent.type";

export const toZoneKey = (scope: GrantScope, id: string | number): string =>
  `${scope}:${id}`;

export const formatZoneLabel = (
  scope: ZoneOption["scope"],
  id: string,
  name: string
): string => (scope === GrantScope.DEPARTEMENT ? `${id} – ${name}` : name);

export const buildCreatedPerimeter = (
  id: number,
  { scope, zoneId, name }: PerimeterFormValues,
  zones: ZoneOption[]
): PerimeterApiRead => {
  const zone = zones.find(
    (option) => option.scope === scope && option.id === zoneId
  );
  return {
    id,
    name,
    scope,
    zoneKey: toZoneKey(scope, zoneId),
    zoneLabel: formatZoneLabel(scope, zoneId, zone?.name ?? ""),
    zoneName: zone?.name ?? null,
  };
};

export const getDefaultPerimeterName = (zone: ZoneOption): string =>
  `${zone.scope === GrantScope.DEPARTEMENT ? "DDETS" : "DREETS"} ${zone.name}`;

export const findPerimetersInZone = (
  perimeters: PerimeterApiRead[],
  zone: ZoneOption
): PerimeterApiRead[] =>
  perimeters.filter(
    ({ zoneKey }) => zoneKey === toZoneKey(zone.scope, zone.id)
  );

export const PERIMETER_SCOPE_LABELS: Record<PerimeterScope, string> = {
  [GrantScope.DEPARTEMENT]: "Département",
  [GrantScope.REGION]: "Région",
  [GrantScope.NATIONAL]: "National",
};

export const NO_ZONE_LABEL = "Sans zone";

export const formatPerimeterAttachment = ({
  scope,
  name,
}: PerimeterApiRead): string =>
  `${scope ? PERIMETER_SCOPE_LABELS[scope] : NO_ZONE_LABEL} – ${name}`;

export const describePerimeterZone = ({
  scope,
  zoneName,
}: PerimeterApiRead): { prefix: string; name: string } => {
  if (scope === GrantScope.DEPARTEMENT && zoneName) {
    return { prefix: "du département", name: zoneName };
  }
  if (scope === GrantScope.REGION && zoneName) {
    return { prefix: "de la région", name: zoneName };
  }
  return NATIONAL_ZONE;
};

export const NATIONAL_ZONE = { prefix: "de", name: "tout le territoire" };
