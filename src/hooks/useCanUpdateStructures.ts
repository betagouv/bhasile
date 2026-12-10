"use client";

import { subject } from "@casl/ability";
import { useAbility } from "@casl/react";

import { StructureApiRead } from "@/schemas/api/structure.schema";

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
