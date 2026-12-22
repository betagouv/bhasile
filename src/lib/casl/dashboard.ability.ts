import { SessionPermissions } from "@/types/global";

import { AppAbility, isOperateurUser } from "./rules";
import {
  canAbilityContributeToStructure,
  canAbilityDoOnStructure,
  getStructurePageAction,
  StructureScope,
} from "./structure.ability";

export const isOperateurDashboardUser = (
  user: SessionPermissions | undefined
): boolean => isOperateurUser(user);

export const canAbilitySeeStructureInDashboard = (
  ability: AppAbility,
  structure: StructureScope
): boolean => canAbilityContributeToStructure(ability, structure);

export const canAbilityExamineAnomalie = (
  ability: AppAbility,
  structure: StructureScope,
  modificationSection?: string | null
): boolean =>
  canAbilityDoOnStructure(
    ability,
    getStructurePageAction("modification", modificationSection ?? null),
    structure
  );
