import { useEffect, useRef, useState } from "react";

import { GrantScope } from "@/generated/prisma/enums";
import { operateurGrantApiSchema } from "@/schemas/api/operateur-user.schema";
import { ZoneOption } from "@/types/agent.type";
import { OperateurGrantApiRead } from "@/types/operateur-user.type";
import {
  buildGrantZoneResolver,
  findGrantConflict,
  shouldSuggestNationalGrant,
} from "@/utils/grant.util";

import { useOperateurStructures } from "./useOperateurStructures";

export const useOperateurAccess = (
  initial: OperateurAccess,
  zones: ZoneOption[],
  canRevertToContact = false
) => {
  const [operateur, setOperateur] = useState(initial.operateur);
  const [grants, setGrants] = useState(initial.grants);
  const [hasPendingGrant, setHasPendingGrant] = useState(false);
  const [hasRemovedStructureGrants, setHasRemovedStructureGrants] =
    useState(false);
  const lastOperateurId = useRef(initial.operateur.id);
  const structures = useOperateurStructures(operateur.id);
  const zoneResolver = buildGrantZoneResolver(zones, structures);
  const conflict = findGrantConflict(grants, zoneResolver);
  const isNationalGrantSuggested = shouldSuggestNationalGrant(
    grants,
    structures.map(({ id }) => id),
    zoneResolver
  );

  useEffect(() => {
    if (!operateur.id || operateur.id === lastOperateurId.current) {
      return;
    }
    lastOperateurId.current = operateur.id;
    if (grants.some(isStructureGrant)) {
      setGrants(grants.filter((grant) => !isStructureGrant(grant)));
      setHasRemovedStructureGrants(true);
    }
  }, [operateur.id, grants]);

  const setOperateurName = (name: string | undefined): void =>
    setOperateur((current) =>
      current.name === name ? current : { id: undefined, name }
    );

  const setOperateurId = (id: number | undefined): void =>
    setOperateur((current) => ({ ...current, id }));

  const toApiAccess = () => ({
    operateurId: operateur.id,
    grants: grants.map((grant) => operateurGrantApiSchema.parse(grant)),
  });

  return {
    operateur,
    setOperateurName,
    setOperateurId,
    grants,
    setGrants,
    structures,
    conflict,
    isNationalGrantSuggested,
    hasPendingGrant,
    setHasPendingGrant,
    hasRemovedStructureGrants,
    canSave:
      (grants.length > 0 ? Boolean(operateur.id) : canRevertToContact) &&
      !conflict &&
      !hasPendingGrant,
    toApiAccess,
  };
};

const isStructureGrant = ({ scope }: OperateurGrantApiRead): boolean =>
  scope === GrantScope.STRUCTURE;

type OperateurAccess = {
  operateur: { id: number | undefined; name: string | undefined };
  grants: OperateurGrantApiRead[];
};
