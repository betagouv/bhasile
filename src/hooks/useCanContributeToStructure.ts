"use client";

import { useAbility } from "@casl/react";

import { type AppAbility } from "@/lib/casl/rules";
import {
  canAbilityContributeToStructure,
  toStructureScope,
} from "@/lib/casl/structure.ability";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const useCanContributeToStructure = (
  structure: StructureApiRead
): boolean => {
  const ability = useAbility<AppAbility>();

  return canAbilityContributeToStructure(ability, toStructureScope(structure));
};
