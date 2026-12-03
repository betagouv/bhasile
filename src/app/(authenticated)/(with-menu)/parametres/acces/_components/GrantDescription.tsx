import { ReactElement } from "react";

import { GrantScope } from "@/generated/prisma/enums";
import { StructureMinimalApiType } from "@/schemas/api/structure.schema";
import { OperateurGrantApiRead } from "@/types/operateur-user.type";
import { describeGrantZone } from "@/utils/grant.util";

import { ZoneDescription } from "./ZoneDescription";

export const GrantDescription = ({
  grant,
  structures,
}: Props): ReactElement => {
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

type Props = {
  grant: OperateurGrantApiRead;
  structures: StructureMinimalApiType[];
};
