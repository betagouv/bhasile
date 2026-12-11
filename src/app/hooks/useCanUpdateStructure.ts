"use client";

import { useCanDoOnStructure } from "@/hooks/useCanDoOnStructure";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const useCanUpdateStructure = (structure: StructureApiRead): boolean =>
  useCanDoOnStructure(structure, "update");
