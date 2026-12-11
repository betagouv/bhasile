import { subject } from "@casl/ability";

import type { Operateur } from "@/generated/prisma/client";
import type { OperateurApiWrite } from "@/schemas/api/operateur.schema";
import { SessionUser } from "@/types/global";

import { AppAbility, defineAbilityFor } from "./rules";

export const canUpdateOperateur = (
  user: SessionUser,
  operateurId: number
): boolean => canAbilityUpdateOperateur(defineAbilityFor(user), operateurId);

export const canAbilityReadOperateur = (
  ability: AppAbility,
  operateurId: number
) => ability.can("read", toOperateurSubject(operateurId));

export const canAbilityUpdateOperateur = (
  ability: AppAbility,
  operateurId: number
) => ability.can("update", toOperateurSubject(operateurId));

export const canAbilityUpdateOperateurName = (
  ability: AppAbility,
  operateurId: number
) => ability.can("update", toOperateurSubject(operateurId), "name");

export const keepUpdatableOperateurFields = (
  user: SessionUser,
  { id, ...fields }: OperateurApiWrite & { id: number }
): OperateurApiWrite => {
  const ability = defineAbilityFor(user);
  const operateurSubject = toOperateurSubject(id);
  const updatableFields = Object.entries(fields).filter(([field]) =>
    ability.can("update", operateurSubject, field)
  );
  return { id, ...Object.fromEntries(updatableFields) };
};

const toOperateurSubject = (operateurId: number) =>
  subject("Operateur", { id: operateurId } as Operateur);
