"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { Select } from "@codegouvfr/react-dsfr/Select";
import { ReactElement } from "react";

import { GrantScope } from "@/generated/prisma/enums";
import { AgentPerimeter } from "@/hooks/useAgentPerimeter";
import { PerimeterApiRead, PerimeterScope } from "@/types/agent.type";
import { PERIMETER_SCOPE_LABELS } from "@/utils/perimeter.util";

import { AccessScopeRows } from "./AccessScopeRows";

export const AccessFields = ({
  access: { scope, changeScope, selected, options, openPerimeterModal },
  perimeterId,
  onChange,
  errorMessage,
}: Props): ReactElement => (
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
            onClick={openPerimeterModal}
          >
            Créer un périmètre
          </Button>
        )}
      </div>
    </div>

    {selected && <AccessScopeRows perimeter={selected} />}
  </>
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

type Props = {
  access: AgentPerimeter;
  perimeterId: number | undefined;
  onChange: (perimeterId: number | undefined) => void;
  errorMessage?: string;
};
