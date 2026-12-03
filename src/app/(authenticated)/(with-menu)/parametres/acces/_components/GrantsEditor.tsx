"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { Select } from "@codegouvfr/react-dsfr/Select";
import { ReactElement, useEffect, useRef, useState } from "react";

import { cn } from "@/app/utils/classname.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { StructureMinimalApiType } from "@/schemas/api/structure.schema";
import { ZoneOption } from "@/types/agent.type";
import { OperateurGrantApiRead } from "@/types/operateur-user.type";
import {
  ACCESS_ROLE_ICONS,
  ACCESS_ROLE_LABELS,
  describeGrantZone,
  getGrantTargetKey,
  GRANT_SCOPE_LABELS,
  GrantConflict,
} from "@/utils/grant.util";
import { formatZoneLabel } from "@/utils/perimeter.util";

import { ZoneDescription } from "./AccessRow";

export const GrantsEditor = ({
  grants,
  onChange,
  zones,
  structures,
  conflict,
  onPendingChange,
}: Props): ReactElement => {
  const [drafts, setDrafts] = useState<GrantDraft[]>([]);
  const nextDraftKey = useRef(0);

  useEffect(() => {
    onPendingChange(drafts.length > 0);
  }, [drafts.length, onPendingChange]);

  const updateDraft = (key: number, patch: Partial<GrantDraft>): void =>
    setDrafts((current) =>
      current.map((draft) =>
        draft.key === key ? { ...draft, ...patch } : draft
      )
    );
  const removeDraft = (key: number): void =>
    setDrafts((current) => current.filter((draft) => draft.key !== key));

  return (
    <div className="flex flex-col gap-6">
      {grants.length > 0 && (
        <ul className="list-none p-0 m-0 flex flex-col gap-6">
          {grants.map((grant, index) => (
            <li key={getGrantTargetKey(grant)} className="pb-0">
              <div className={cn(ROW_GRID, "items-center")}>
                <span className="flex items-center gap-4">
                  <span
                    className={`${grant.scope === GrantScope.STRUCTURE ? "fr-icon-building-line" : "fr-icon-focus-3-line"} text-title-blue-france`}
                    aria-hidden="true"
                  />
                  <span>
                    <GrantDescription grant={grant} structures={structures} />
                  </span>
                </span>
                <RoleSelect
                  id={`grant-role-${getGrantTargetKey(grant)}`}
                  label={`Permission sur ${grant.targetName || "tout le territoire"}`}
                  hideLabel
                  value={grant.role}
                  onChange={(role) =>
                    onChange(
                      grants.map((other, otherIndex) =>
                        otherIndex === index ? { ...other, role } : other
                      )
                    )
                  }
                />
                <span />
                <RemoveButton
                  title="Retirer cet accès"
                  onClick={() =>
                    onChange(
                      grants.filter((_, otherIndex) => otherIndex !== index)
                    )
                  }
                />
              </div>
              {conflict?.index === index && (
                <p className="fr-error-text mt-1">{conflict.message}</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {drafts.map((draft) => (
        <GrantDraftRow
          key={draft.key}
          draft={draft}
          grants={grants}
          zones={zones}
          structures={structures}
          onChange={(patch) => updateDraft(draft.key, patch)}
          onConfirm={(grant) => {
            onChange([...grants, grant]);
            removeDraft(draft.key);
          }}
          onRemove={() => removeDraft(draft.key)}
        />
      ))}

      <button
        type="button"
        className="fr-link fr-icon-add-line fr-link--icon-left self-start"
        onClick={() =>
          setDrafts((current) => [
            ...current,
            {
              key: nextDraftKey.current++,
              scope: "",
              targetId: "",
              role: AccessRole.LECTEUR,
            },
          ])
        }
      >
        Ajouter un accès
      </button>
    </div>
  );
};

const GrantDescription = ({
  grant,
  structures,
}: {
  grant: OperateurGrantApiRead;
  structures: StructureMinimalApiType[];
}): ReactElement => {
  if (grant.scope !== GrantScope.STRUCTURE) {
    return (
      <ZoneDescription
        zone={describeGrantZone(grant)}
        suffix="et leur éventuel CPOM, de l’opérateur rattaché"
      />
    );
  }
  const nom = structures.find(({ id }) => id === grant.structureId)?.nom;
  return (
    <>
      <strong>{nom ? `${grant.targetName} – ${nom}` : grant.targetName}</strong>
      ,
      <br />
      et son éventuel CPOM
    </>
  );
};

const GrantDraftRow = ({
  draft,
  grants,
  zones,
  structures,
  onChange,
  onConfirm,
  onRemove,
}: {
  draft: GrantDraft;
  grants: OperateurGrantApiRead[];
  zones: ZoneOption[];
  structures: StructureMinimalApiType[];
  onChange: (patch: Partial<GrantDraft>) => void;
  onConfirm: (grant: OperateurGrantApiRead) => void;
  onRemove: () => void;
}): ReactElement => {
  const targets = getTargets(draft.scope, zones, structures);
  const grant = toGrant(draft, targets);
  const isDuplicate =
    grant !== null &&
    grants.some(
      (other) => getGrantTargetKey(other) === getGrantTargetKey(grant)
    );

  return (
    <div>
      <div className={cn(ROW_GRID, "items-end")}>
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
              label={
                draft.scope === GrantScope.STRUCTURE ? "Structure" : "Zone"
              }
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
        <Button
          size="small"
          iconId="fr-icon-check-line"
          type="button"
          title="Confirmer l’accès"
          className="rounded-full! mb-1"
          disabled={!grant || isDuplicate}
          onClick={() => grant && onConfirm(grant)}
        />
        <RemoveButton
          title="Annuler cet accès"
          className="mb-1"
          onClick={onRemove}
        />
      </div>
      {isDuplicate && (
        <p className="fr-error-text mt-1">
          Un accès porte déjà sur cette cible
        </p>
      )}
    </div>
  );
};

const RoleSelect = ({
  id,
  label,
  hideLabel = false,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hideLabel?: boolean;
  value: AccessRole;
  onChange: (role: AccessRole) => void;
}): ReactElement => (
  <div className="relative">
    <Select
      label={hideLabel ? <span className="fr-sr-only">{label}</span> : label}
      className={cn("mb-0 [&_select]:pl-10", hideLabel && "[&_select]:mt-0!")}
      nativeSelectProps={{
        id,
        value,
        onChange: (event) => onChange(event.target.value as AccessRole),
      }}
    >
      {ROLES.map((role) => (
        <option key={role} value={role}>
          {ACCESS_ROLE_LABELS[role]}
        </option>
      ))}
    </Select>
    <span
      className={`${ACCESS_ROLE_ICONS[value]} fr-icon--sm absolute left-3 bottom-2.5 pointer-events-none`}
      aria-hidden="true"
    />
  </div>
);

const RemoveButton = ({
  title,
  className,
  onClick,
}: {
  title: string;
  className?: string;
  onClick: () => void;
}): ReactElement => (
  <Button
    priority="tertiary no outline"
    size="small"
    iconId="fr-icon-delete-line"
    type="button"
    title={title}
    className={cn("bg-action-low-blue-france", className)}
    onClick={onClick}
  />
);

const getTargets = (
  scope: GrantScope | "",
  zones: ZoneOption[],
  structures: StructureMinimalApiType[]
): GrantTarget[] => {
  if (scope === GrantScope.STRUCTURE) {
    return structures.map(({ id, codeBhasile, nom }) => ({
      id: String(id),
      label: [codeBhasile, nom].filter(Boolean).join(" – "),
      name: codeBhasile ?? String(id),
    }));
  }
  if (scope === GrantScope.REGION || scope === GrantScope.DEPARTEMENT) {
    return zones
      .filter((zone) => zone.scope === scope)
      .map((zone) => ({
        id: zone.id,
        label: formatZoneLabel(zone.scope, zone.id, zone.name),
        name: zone.name,
      }));
  }
  return [];
};

const toGrant = (
  { scope, targetId, role }: GrantDraft,
  targets: GrantTarget[]
): OperateurGrantApiRead | null => {
  if (scope === GrantScope.NATIONAL) {
    return { scope, role, targetName: "" };
  }
  const target = targets.find(({ id }) => id === targetId);
  if (!target) {
    return null;
  }
  switch (scope) {
    case GrantScope.REGION:
      return {
        scope,
        role,
        regionId: Number(targetId),
        targetName: target.name,
      };
    case GrantScope.DEPARTEMENT:
      return {
        scope,
        role,
        departementNumero: targetId,
        targetName: target.name,
      };
    case GrantScope.STRUCTURE:
      return {
        scope,
        role,
        structureId: Number(targetId),
        targetName: target.name,
      };
    default:
      return null;
  }
};

const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_11rem_2rem_2rem] gap-x-4";

const SCOPES = Object.keys(GRANT_SCOPE_LABELS) as GrantScope[];

const ROLES = Object.keys(ACCESS_ROLE_LABELS) as AccessRole[];

type GrantDraft = {
  key: number;
  scope: GrantScope | "";
  targetId: string;
  role: AccessRole;
};

type GrantTarget = { id: string; label: string; name: string };

type Props = {
  grants: OperateurGrantApiRead[];
  onChange: (grants: OperateurGrantApiRead[]) => void;
  zones: ZoneOption[];
  structures: StructureMinimalApiType[];
  conflict: GrantConflict | null;
  onPendingChange: (hasPending: boolean) => void;
};
