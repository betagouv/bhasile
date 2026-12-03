import { Select } from "@codegouvfr/react-dsfr/Select";
import { ReactElement } from "react";

import { cn } from "@/app/utils/classname.util";
import { AccessRole } from "@/generated/prisma/enums";
import { ACCESS_ROLE_ICONS, ACCESS_ROLE_LABELS } from "@/utils/grant.util";

export const RoleSelect = ({
  id,
  label,
  hideLabel = false,
  value,
  onChange,
}: Props): ReactElement => (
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

const ROLES = Object.keys(ACCESS_ROLE_LABELS) as AccessRole[];

type Props = {
  id: string;
  label: string;
  hideLabel?: boolean;
  value: AccessRole;
  onChange: (role: AccessRole) => void;
};
