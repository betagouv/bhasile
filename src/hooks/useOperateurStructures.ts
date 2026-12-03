import { useEffect, useState } from "react";

import { StructureMinimalApiType } from "@/schemas/api/structure.schema";

export const useOperateurStructures = (
  operateurId: number | undefined
): StructureMinimalApiType[] => {
  const [structures, setStructures] = useState<StructureMinimalApiType[]>([]);

  useEffect(() => {
    if (!operateurId) {
      setStructures([]);
      return;
    }
    let isCurrent = true;
    const params = new URLSearchParams({
      operateurs: String(operateurId),
      selection: "true",
    });
    fetch(`/api/structures?${params.toString()}`)
      .then((response) => (response.ok ? response.json() : { structures: [] }))
      .then(({ structures }: { structures: StructureMinimalApiType[] }) => {
        if (isCurrent) {
          setStructures(
            structures.filter(({ operateur }) => operateur?.id === operateurId)
          );
        }
      })
      .catch(() => isCurrent && setStructures([]));
    return () => {
      isCurrent = false;
    };
  }, [operateurId]);

  return structures;
};
