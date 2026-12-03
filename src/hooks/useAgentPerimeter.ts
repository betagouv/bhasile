import { useState } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { GrantScope } from "@/generated/prisma/enums";
import {
  PerimeterFormValues,
  toPerimeterApiCreate,
} from "@/schemas/forms/base/perimeter.schema";
import {
  PerimeterApiRead,
  PerimeterScope,
  ZoneOption,
} from "@/types/agent.type";
import { FetchState } from "@/types/fetch-state.type";
import { buildCreatedPerimeter } from "@/utils/perimeter.util";

import { useAgents } from "./useAgents";
import { useModalTarget } from "./useModalTarget";

export const useAgentPerimeter = ({
  perimeters,
  zones,
  perimeterId,
  onChange,
  modal,
}: Params) => {
  const [createdPerimeter, setCreatedPerimeter] =
    useState<PerimeterApiRead | null>(null);
  const knownPerimeters =
    createdPerimeter && !perimeters.some(({ id }) => id === createdPerimeter.id)
      ? [...perimeters, createdPerimeter]
      : perimeters;
  const selected = knownPerimeters.find(({ id }) => id === perimeterId);
  const [scope, setScope] = useState<PerimeterScope>(
    selected?.scope ?? GrantScope.DEPARTEMENT
  );
  const { addPerimeter } = useAgents();
  const { getFetchState } = useFetchState();
  const perimeterModal = useModalTarget<null>(modal);
  const { mutate: savePerimeter } = useSaveMutation(
    PERIMETER_SAVE_KEY,
    (values: PerimeterFormValues) => addPerimeter(toPerimeterApiCreate(values))
  );

  const changeScope = (nextScope: PerimeterScope): void => {
    setScope(nextScope);
    if (selected?.scope !== nextScope) {
      onChange(undefined);
    }
  };

  const createPerimeter = async (
    values: PerimeterFormValues
  ): Promise<boolean> => {
    const perimeter = await savePerimeter(values);
    if (perimeter) {
      setCreatedPerimeter(buildCreatedPerimeter(perimeter.id, values, zones));
      setScope(values.scope);
      onChange(perimeter.id);
    }
    return perimeter !== null;
  };

  return {
    scope,
    changeScope,
    selected,
    options: knownPerimeters
      .filter(
        (perimeter) => perimeter.scope === scope || perimeter === selected
      )
      .sort((first, second) =>
        first.zoneLabel.localeCompare(second.zoneLabel, "fr", { numeric: true })
      ),
    openPerimeterModal: () => perimeterModal.open(null),
    perimeterModal:
      scope === GrantScope.NATIONAL
        ? null
        : {
            openCount: perimeterModal.openCount,
            initialScope: scope,
            zones,
            perimeters: knownPerimeters,
            isSaving: getFetchState(PERIMETER_SAVE_KEY) === FetchState.LOADING,
            onSubmit: createPerimeter,
          },
  };
};

export type AgentPerimeter = ReturnType<typeof useAgentPerimeter>;

const PERIMETER_SAVE_KEY = "perimeter-save";

type Params = {
  perimeters: PerimeterApiRead[];
  zones: ZoneOption[];
  perimeterId: number | undefined;
  onChange: (perimeterId: number | undefined) => void;
  modal: { open: () => void };
};
