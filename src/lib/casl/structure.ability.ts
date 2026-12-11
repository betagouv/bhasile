import { subject } from "@casl/ability";
import { accessibleBy } from "@casl/prisma";

import type { Prisma, Structure } from "@/generated/prisma/client";
import { SessionPermissions, SessionUser } from "@/types/global";

import {
  AppAbility,
  defineAbilityFor,
  isAgent,
  NO_RECORD_WHERE,
  OPERATEUR_STRUCTURE_ACTIONS,
  StructureAction,
} from "./rules";

export const canSeeOperateurNotice = (
  user: SessionPermissions | undefined
): boolean => user !== undefined && !user.isSuperAdmin && !isAgent(user);

export const getReadableStructureWhere = (
  user: SessionUser | undefined
): Prisma.StructureWhereInput => {
  const ability = defineAbilityFor(user);
  return ability.can("read", "Structure")
    ? accessibleBy(ability).Structure
    : NO_RECORD_WHERE;
};

export const getReadableDepartementNumeros = (
  user: SessionUser
): Set<string> | null => {
  if (user.isSuperAdmin || user.grants.some((grant) => grant.isNational)) {
    return null;
  }
  return new Set(user.grants.flatMap((grant) => grant.departementNumeros));
};

export const canAbilityReadStructure = (
  ability: AppAbility,
  structure: StructureScope
) =>
  ability.can(
    "read",
    subject("Structure", {
      id: structure.id,
      departementAdministratif: structure.departementAdministratif,
      operateurId: structure.operateurId,
    } as Structure)
  );

export const canUpdateStructure = (
  user: SessionPermissions,
  structure?: StructureScope | null
) => canAbilityUpdateStructure(defineAbilityFor(user), structure ?? {});

export const canAbilityUpdateSomeStructure = (ability: AppAbility) =>
  ability.can("update", "Structure");

export const canAbilityUpdateDepartement = (
  ability: AppAbility,
  departementAdministratif?: string | null
) => canAbilityUpdateStructure(ability, { departementAdministratif });

export const canAbilityUpdateStructure = (
  ability: AppAbility,
  structure: StructureScope
) => canAbilityDoOnStructure(ability, "update", structure);

export const canAbilityDoOnStructure = (
  ability: AppAbility,
  action: StructureAction,
  { id, departementAdministratif, operateurId }: StructureScope
) =>
  ability.can(
    action,
    subject("Structure", {
      id,
      departementAdministratif,
      operateurId,
    } as Structure)
  );

export const canDoOnStructure = (
  user: SessionPermissions,
  action: StructureAction,
  structure: StructureScope
) => canAbilityDoOnStructure(defineAbilityFor(user), action, structure);

export const canAbilityContributeToStructure = (
  ability: AppAbility,
  structure: StructureScope
) =>
  OPERATEUR_STRUCTURE_ACTIONS.some((action) =>
    canAbilityDoOnStructure(ability, action, structure)
  );

export const canContributeToStructure = (
  user: SessionPermissions,
  structure: StructureScope
) => canAbilityContributeToStructure(defineAbilityFor(user), structure);

export const canUpdateStructureFields = (
  user: SessionPermissions,
  structure: StructureScope,
  fields: string[]
): boolean => {
  const ability = defineAbilityFor(user);
  return fields.every((field) => {
    const action = getStructureFieldAction(field);
    return (
      action !== undefined &&
      canAbilityDoOnStructure(ability, action, structure)
    );
  });
};

const getStructureFieldAction = (field: string): StructureAction | undefined =>
  STRUCTURE_FIELD_ACTIONS[field as OperateurUpdatableStructureField];

const STRUCTURE_FIELD_ACTIONS = {
  nom: "updateDescription",
  public: "updateDescription",
  adresseAdministrative: "updateDescription",
  codePostalAdministratif: "updateDescription",
  communeAdministrative: "updateDescription",
  departementAdministratif: "updateDescription",
  antennes: "updateDescription",
  dnaStructures: "updateDescription",
  structureFinesses: "updateDescription",
  adresses: "updateAdresses",
  structureTypologies: "updateTypePlaces",
  documentsFinanciers: "updateDocumentsFinanciers",
} as const satisfies Record<string, StructureAction>;

export type OperateurUpdatableStructureField =
  keyof typeof STRUCTURE_FIELD_ACTIONS;

export const OPERATEUR_UPDATABLE_STRUCTURE_FIELDS = Object.keys(
  STRUCTURE_FIELD_ACTIONS
) as OperateurUpdatableStructureField[];

export const getStructurePageAction = (
  structureForm: StructureForm,
  pageSegment: string | null
): StructureAction => {
  const pageActions: Partial<Record<string, StructureAction>> =
    STRUCTURE_PAGE_ACTIONS[structureForm];
  return pageActions[pageSegment ?? ""] ?? "update";
};

export type StructureForm = keyof typeof STRUCTURE_PAGE_ACTIONS;

const STRUCTURE_PAGE_ACTIONS = {
  modification: {
    description: "updateDescription",
    adresses: "updateAdresses",
    "type-places": "updateTypePlaces",
    "documents-financiers": "updateDocumentsFinanciers",
  },
  actualisation: {
    "01-places": "updateTypePlaces",
    "02-documents-financiers": "updateDocumentsFinanciers",
  },
  finalisation: {},
} as const satisfies Record<string, Record<string, StructureAction>>;

export const toStructureScope = ({
  id,
  departementAdministratif,
  operateur,
}: StructureWithOperateur): StructureScope => ({
  id,
  departementAdministratif,
  operateurId: operateur?.id ?? null,
});

type StructureWithOperateur = {
  id?: number;
  departementAdministratif?: string | null;
  operateur?: { id?: number } | null;
};

export type StructureScope = {
  id?: number;
  departementAdministratif?: string | null;
  operateurId?: number | null;
};
