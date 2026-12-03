import { ReactElement } from "react";

import { GrantScope } from "@/generated/prisma/enums";
import { PerimeterApiRead } from "@/types/agent.type";
import { describePerimeterZone, NATIONAL_ZONE } from "@/utils/perimeter.util";

import { AccessScopeRow } from "./AccessScopeRow";

export const AccessScopeRows = ({ perimeter }: Props): ReactElement => (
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

type Props = {
  perimeter: PerimeterApiRead;
};
