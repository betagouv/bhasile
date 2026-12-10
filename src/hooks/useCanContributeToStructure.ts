"use client";

import { useAbility } from "@casl/react";

import {
  type AppAbility,
  canAbilityContributeToStructure,
  toStructureScope,
} from "@/lib/casl";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const useCanContributeToStructure = (
  structure: StructureApiRead
): boolean => {
  const ability = useAbility<AppAbility>();

  return canAbilityContributeToStructure(ability, toStructureScope(structure));
};
