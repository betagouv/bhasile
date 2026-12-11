"use client";

import { useAbility } from "@casl/react";

import {
  type AppAbility,
  canAbilityDoOnStructure,
  type StructureAction,
  toStructureScope,
} from "@/lib/casl";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const useCanDoOnStructure = (
  structure: StructureApiRead,
  action: StructureAction
): boolean => {
  const ability = useAbility<AppAbility>();

  return canAbilityDoOnStructure(ability, action, toStructureScope(structure));
};
