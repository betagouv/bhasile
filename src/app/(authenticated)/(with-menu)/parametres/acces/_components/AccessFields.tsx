"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { Select } from "@codegouvfr/react-dsfr/Select";
import { ReactElement, useState } from "react";

import { useSaveMutation } from "@/app/hooks/useSaveMutation";
import { useFetchState } from "@/contexts/FetchStateContext";
import { GrantScope } from "@/generated/prisma/enums";
import { useAgents } from "@/hooks/useAgents";
import { useModalTarget } from "@/hooks/useModalTarget";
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
import {
  buildCreatedPerimeter,
  describePerimeterZone,
  NATIONAL_ZONE,
  PERIMETER_SCOPE_LABELS,
} from "@/utils/perimeter.util";

import {
  PerimeterCreateModal,
  perimeterCreateModal,
} from "./PerimeterCreateModal";

export const AccessFields = ({
  perimeters,
  zones,
  perimeterId,
  onChange,
  errorMessage,
}: Props): ReactElement => {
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
  const perimeterModal = useModalTarget<null>(perimeterCreateModal);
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

  const options = knownPerimeters
    .filter((perimeter) => perimeter.scope === scope || perimeter === selected)
    .sort((first, second) =>
      first.zoneLabel.localeCompare(second.zoneLabel, "fr", { numeric: true })
    );

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
        <Select
          label="Échelle rattachement"
          nativeSelectProps={{
            value: scope,
            onChange: (event) =>
              changeScope(event.target.value as PerimeterScope),
          }}
        >
          {SCOPES.map((value) => (
            <option key={value} value={value}>
              {PERIMETER_SCOPE_LABELS[value]}
            </option>
          ))}
        </Select>
        <div>
          <Select
            label="Entité rattachement"
            nativeSelectProps={{
              value: perimeterId ?? "",
              onChange: (event) =>
                onChange(
                  event.target.value ? Number(event.target.value) : undefined
                ),
            }}
            state={errorMessage ? "error" : "default"}
            stateRelatedMessage={errorMessage}
          >
            <option value="">
              {options.length === 0
                ? "Aucune entité à cette échelle"
                : "Choisir une entité"}
            </option>
            {options.map((perimeter) => (
              <option key={perimeter.id} value={perimeter.id}>
                {formatEntityLabel(perimeter)}
              </option>
            ))}
          </Select>
          {scope !== GrantScope.NATIONAL && (
            <Button
              priority="tertiary no outline"
              size="small"
              iconId="fr-icon-add-line"
              type="button"
              className="-mt-4 mb-6"
              onClick={() => perimeterModal.open(null)}
            >
              Créer un périmètre
            </Button>
          )}
        </div>
      </div>

      {selected && <AccessScopeRows perimeter={selected} />}

      {scope !== GrantScope.NATIONAL && (
        <PerimeterCreateModal
          openCount={perimeterModal.openCount}
          initialScope={scope}
          zones={zones}
          perimeters={knownPerimeters}
          isSaving={getFetchState(PERIMETER_SAVE_KEY) === FetchState.LOADING}
          onSubmit={async (values) => {
            const perimeter = await savePerimeter(values);
            if (perimeter) {
              setCreatedPerimeter(
                buildCreatedPerimeter(perimeter.id, values, zones)
              );
              setScope(values.scope);
              onChange(perimeter.id);
            }
            return perimeter !== null;
          }}
        />
      )}
    </>
  );
};

const AccessScopeRows = ({
  perimeter,
}: {
  perimeter: PerimeterApiRead;
}): ReactElement => (
  <ul className="list-none p-0 m-0 flex flex-col gap-4">
    {(perimeter.scope === GrantScope.DEPARTEMENT ||
      perimeter.scope === GrantScope.REGION) && (
      <AccessScopeRow
        zone={describePerimeterZone(perimeter)}
        role="Administrer"
        icon="fr-icon-user-setting-line"
      />
    )}
    <AccessScopeRow zone={NATIONAL_ZONE} role="Voir" icon="fr-icon-eye-line" />
    {perimeter.scope === null && (
      <li className="text-mention-grey text-sm pb-0">
        Ce périmètre n’a pas de zone valide : il ne donne aucun droit
        d’administration.
      </li>
    )}
  </ul>
);

const AccessScopeRow = ({
  zone,
  role,
  icon,
}: {
  zone: { prefix: string; name: string };
  role: string;
  icon: string;
}): ReactElement => (
  <li className="flex items-center justify-between gap-6 pb-0">
    <span className="flex items-center gap-4">
      <span
        className="fr-icon-focus-3-line text-title-blue-france"
        aria-hidden="true"
      />
      <span>
        Toutes les structures {zone.prefix} <strong>{zone.name}</strong>,
        <br />
        leur éventuel CPOM et leur opérateur
      </span>
    </span>
    <span
      className="flex items-center gap-3 bg-contrast-grey text-mention-grey px-4 py-1.5 min-w-46"
      title="Non modifiable"
    >
      <span className={`${icon} fr-icon--sm`} aria-hidden="true" />
      <span className="grow">{role}</span>
      <span className="fr-icon-lock-line fr-icon--sm" aria-hidden="true" />
    </span>
  </li>
);

const formatEntityLabel = ({
  scope,
  name,
  zoneLabel,
}: PerimeterApiRead): string =>
  scope === GrantScope.NATIONAL ? name : `${name} · ${zoneLabel}`;

const SCOPES: PerimeterScope[] = [
  GrantScope.DEPARTEMENT,
  GrantScope.REGION,
  GrantScope.NATIONAL,
];

const PERIMETER_SAVE_KEY = "perimeter-save";

type Props = {
  perimeters: PerimeterApiRead[];
  zones: ZoneOption[];
  perimeterId: number | undefined;
  onChange: (perimeterId: number | undefined) => void;
  errorMessage?: string;
};
