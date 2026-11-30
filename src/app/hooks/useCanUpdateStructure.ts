"use client";

import { subject } from "@casl/ability";
import { useAbility } from "@casl/react";

import {
  type AppAbility,
  canAbilityContributeToStructure,
  canAbilityDoOnStructure,
  type StructureAction,
  toStructureScope,
} from "@/lib/casl";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const useCanUpdateStructure = (structure: StructureApiRead): boolean =>
  useCanDoOnStructure(structure, "update");

export const useCanDoOnStructure = (
  structure: StructureApiRead,
  action: StructureAction
): boolean => {
  const ability = useAbility<AppAbility>();

  return canAbilityDoOnStructure(ability, action, toStructureScope(structure));
};

export const useCanContributeToStructure = (
  structure: StructureApiRead
): boolean => {
  const ability = useAbility<AppAbility>();

  return canAbilityContributeToStructure(ability, toStructureScope(structure));
};

export const useCanUpdateStructures = (): ((structure: {
  id: number;
  departementAdministratif?: string;
}) => boolean) => {
  const ability = useAbility();

  return ({ id, departementAdministratif }) =>
    ability.can(
      "update",
      subject("Structure", { id, departementAdministratif } as StructureApiRead)
    );
};
