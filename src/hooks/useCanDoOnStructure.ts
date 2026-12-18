"use client";

import { useAbility } from "@casl/react";

import { type AppAbility, type StructureAction } from "@/lib/casl/rules";
import {
  canAbilityDoOnStructure,
  toStructureScope,
} from "@/lib/casl/structure.ability";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const useCanDoOnStructure = (
  structure: StructureApiRead,
  action: StructureAction
): boolean => {
  const ability = useAbility<AppAbility>();

  return canAbilityDoOnStructure(ability, action, toStructureScope(structure));
};
