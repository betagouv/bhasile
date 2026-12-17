import { AppAbility, toStructureScope } from "@/lib/casl";
import { canAbilitySeeStructureInDashboard } from "@/lib/casl/dashboard.ability";
import {
  matchesStructureFilters,
  ParsedFilters,
} from "@/utils/filters.util";

type ScopedStructure = {
  id: number;
  departementAdministratif: string;
  operateur: { id: number } | null;
  type: string | null;
};

export const isStructureInDashboardScope = (
  structure: ScopedStructure,
  ability: AppAbility,
  filters: ParsedFilters
): boolean =>
  canAbilitySeeStructureInDashboard(ability, toStructureScope(structure)) &&
  matchesStructureFilters(
    {
      departement: structure.departementAdministratif,
      operateurId: structure.operateur?.id,
      type: structure.type,
    },
    filters
  );
