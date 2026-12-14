import { PropsWithChildren, ReactElement } from "react";

import { GrantScope } from "@/generated/prisma/enums";
import { StructureMinimalApiType } from "@/schemas/api/structure.schema";
import { OperateurGrantApiRead } from "@/types/operateur-user.type";

import { GrantDescription } from "./GrantDescription";

export const GrantLabel = ({
  grant,
  structures,
  children,
}: Props): ReactElement => (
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

type Props = PropsWithChildren<{
  grant: OperateurGrantApiRead;
  structures: StructureMinimalApiType[];
}>;
