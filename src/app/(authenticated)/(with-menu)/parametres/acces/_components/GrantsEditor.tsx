"use client";

import {
  PropsWithChildren,
  ReactElement,
  useEffect,
  useRef,
  useState,
} from "react";

import { DeleteButton } from "@/app/components/common/DeleteButton";
import { cn } from "@/app/utils/classname.util";
import { AccessRole, GrantScope } from "@/generated/prisma/enums";
import { StructureMinimalApiType } from "@/schemas/api/structure.schema";
import { ZoneOption } from "@/types/agent.type";
import { OperateurGrantApiRead } from "@/types/operateur-user.type";
import {
  ACCESS_ROLE_ICONS,
  ACCESS_ROLE_LABELS,
  getGrantTargetKey,
  GrantConflict,
} from "@/utils/grant.util";
import { formatZoneLabel } from "@/utils/perimeter.util";

import { GrantDescription } from "./GrantDescription";
import {
  GRANT_ROW_GRID,
  GrantDraft,
  GrantDraftRow,
  GrantTarget,
} from "./GrantDraftRow";
import { LockedRole } from "./LockedRole";
import { RoleSelect } from "./RoleSelect";

export const GrantsEditor = ({
  grants,
  contactGrants = [],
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

  const commit = (
    nextGrants: OperateurGrantApiRead[],
    nextDrafts: GrantDraft[]
  ): void => {
    const promoted = promoteCompleteDrafts(
      nextGrants,
      nextDrafts,
      zones,
      structures
    );
    if (promoted.grants !== grants) {
      onChange(promoted.grants);
    }
    setDrafts(promoted.drafts);
  };
  const updateDraft = (draft: GrantDraft, patch: Partial<GrantDraft>): void =>
    commit(
      grants,
      drafts.map((other) =>
        other.key === draft.key ? { ...draft, ...patch } : other
      )
    );

  return (
    <div className="flex flex-col gap-6">
      {contactGrants.length + grants.length > 0 && (
        <ul className="list-none p-0 m-0 flex flex-col gap-6">
          {contactGrants.map((grant) => (
            <li key={`contact-${getGrantTargetKey(grant)}`} className="pb-0">
              <div className={cn(GRANT_ROW_GRID, "items-center")}>
                <GrantLabel grant={grant} structures={structures}>
                  <span className="block text-mention-grey text-sm">
                    En tant que contact de la structure
                  </span>
                </GrantLabel>
                <LockedRole
                  role={ACCESS_ROLE_LABELS[grant.role]}
                  icon={ACCESS_ROLE_ICONS[grant.role]}
                />
              </div>
            </li>
          ))}
          {grants.map((grant, index) => (
            <li key={getGrantTargetKey(grant)} className="pb-0">
              <div className={cn(GRANT_ROW_GRID, "items-center")}>
                <GrantLabel grant={grant} structures={structures} />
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
                <DeleteButton
                  size="small"
                  backgroundColor="blue"
                  title="Retirer cet accès"
                  onClick={() =>
                    commit(
                      grants.filter((_, otherIndex) => otherIndex !== index),
                      drafts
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

      {drafts.map((draft) => {
        const targets = getTargets(draft.scope, zones, structures);
        const grant = toGrant(draft, targets);
        return (
          <GrantDraftRow
            key={draft.key}
            draft={draft}
            targets={targets}
            isDuplicate={grant !== null && isDuplicateGrant(grant, grants)}
            onChange={(patch) => updateDraft(draft, patch)}
            onRemove={() =>
              setDrafts(drafts.filter((other) => other.key !== draft.key))
            }
          />
        );
      })}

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

const GrantLabel = ({
  grant,
  structures,
  children,
}: PropsWithChildren<{
  grant: OperateurGrantApiRead;
  structures: StructureMinimalApiType[];
}>): ReactElement => (
  <span className="flex items-center gap-4">
    <span
      className={`${grant.scope === GrantScope.STRUCTURE ? "fr-icon-building-line" : "fr-icon-focus-3-line"} text-title-blue-france`}
      aria-hidden="true"
    />
    <span>
      <GrantDescription grant={grant} structures={structures} />
      {children}
    </span>
  </span>
);

const promoteCompleteDrafts = (
  grants: OperateurGrantApiRead[],
  drafts: GrantDraft[],
  zones: ZoneOption[],
  structures: StructureMinimalApiType[]
): { grants: OperateurGrantApiRead[]; drafts: GrantDraft[] } =>
  drafts.reduce(
    (promoted, draft) => {
      const grant = toGrant(draft, getTargets(draft.scope, zones, structures));
      return grant && !isDuplicateGrant(grant, promoted.grants)
        ? { ...promoted, grants: [...promoted.grants, grant] }
        : { ...promoted, drafts: [...promoted.drafts, draft] };
    },
    { grants, drafts: [] as GrantDraft[] }
  );

const isDuplicateGrant = (
  grant: OperateurGrantApiRead,
  grants: OperateurGrantApiRead[]
): boolean =>
  grants.some((other) => getGrantTargetKey(other) === getGrantTargetKey(grant));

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

type Props = {
  grants: OperateurGrantApiRead[];
  contactGrants?: OperateurGrantApiRead[];
  onChange: (grants: OperateurGrantApiRead[]) => void;
  zones: ZoneOption[];
  structures: StructureMinimalApiType[];
  conflict: GrantConflict | null;
  onPendingChange: (hasPending: boolean) => void;
};
