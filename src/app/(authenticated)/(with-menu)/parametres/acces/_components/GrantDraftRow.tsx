import { Select } from "@codegouvfr/react-dsfr/Select";
import { ReactElement } from "react";

import { DeleteButton } from "@/app/components/common/DeleteButton";
import { cn } from "@/app/utils/classname.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { GRANT_SCOPE_LABELS } from "@/utils/grant.util";

import { RoleSelect } from "./RoleSelect";

export const GrantDraftRow = ({
  draft,
  targets,
  isDuplicate,
  onChange,
  onRemove,
}: Props): ReactElement => (
  <div>
    <div className={cn(GRANT_ROW_GRID, "items-end")}>
      <div className="grid grid-cols-[14rem_minmax(0,1fr)] gap-x-4 items-end">
        <Select
          label="Échelle"
          className="mb-0"
          nativeSelectProps={{
            value: draft.scope,
            onChange: (event) =>
              onChange({
                scope: event.target.value as GrantScope | "",
                targetId: "",
              }),
          }}
        >
          <option value="">Choisir une option</option>
          {SCOPES.map((scope) => (
            <option key={scope} value={scope}>
              {GRANT_SCOPE_LABELS[scope]}
            </option>
          ))}
        </Select>
        {draft.scope && draft.scope !== GrantScope.NATIONAL ? (
          <Select
            label={draft.scope === GrantScope.STRUCTURE ? "Structure" : "Zone"}
            className="mb-0"
            nativeSelectProps={{
              value: draft.targetId,
              onChange: (event) => onChange({ targetId: event.target.value }),
            }}
          >
            <option value="">
              {targets.length === 0 ? "Aucun choix disponible" : "Choisir"}
            </option>
            {targets.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        ) : (
          <span />
        )}
      </div>
      <RoleSelect
        id={`grant-draft-role-${draft.key}`}
        label="Permission"
        value={draft.role}
        onChange={(role) => onChange({ role })}
      />
      <DeleteButton
        size="small"
        backgroundColor="blue"
        title="Annuler cet accès"
        className="mb-1"
        onClick={onRemove}
      />
    </div>
    {isDuplicate && (
      <p className="fr-error-text mt-1">Un accès porte déjà sur cette cible</p>
    )}
  </div>
);

export const GRANT_ROW_GRID =
  "grid grid-cols-[minmax(0,1fr)_11rem_2rem] gap-x-4";

const SCOPES = Object.keys(GRANT_SCOPE_LABELS) as GrantScope[];

export type GrantDraft = {
  key: number;
  scope: GrantScope | "";
  targetId: string;
  role: AccessRole;
};

export type GrantTarget = { id: string; label: string; name: string };

type Props = {
  draft: GrantDraft;
  targets: GrantTarget[];
  isDuplicate: boolean;
  onChange: (patch: Partial<GrantDraft>) => void;
  onRemove: () => void;
};
