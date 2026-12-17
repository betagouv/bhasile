import Link from "next/link";
import { ReactElement } from "react";

import { getOperateurActualisations } from "@/app/api/dashboard/initialisations-actualisations/initialisations-actualisations.service";
import { Badge } from "@/app/components/common/Badge";
import { formatDate } from "@/app/utils/date.util";
import { getPageParam, SearchParams } from "@/app/utils/search-params.util";
import { OperateurActualisationRow } from "@/types/dashboard.type";
import { SessionUser } from "@/types/global";
import { addDashboardOrigin } from "@/utils/dashboardOrigin.util";

import { Block } from "./Block";
import { BlockTitle } from "./BlockTitle";
import { ACTUALISATIONS_BLOCK_HEADER } from "./dashboardBlocks";
import { DashboardPagination } from "./DashboardPagination";
import { buildCommuneLabel } from "./InitialisationActualisationRow";

export const ActualisationsBlock = async ({
  user,
  searchParams,
}: Props): Promise<ReactElement> => {
  const page = getPageParam(searchParams, "actualisationsPage");
  const { deadline, isDeadlinePassed, total, rows } =
    await getOperateurActualisations(user, page);

  const deadlineLabel = `Avant le ${formatDate(deadline ?? undefined)}`;

  return (
    <Block>
      <BlockTitle
        title={ACTUALISATIONS_BLOCK_HEADER.title}
        total={total}
        iconClassName={ACTUALISATIONS_BLOCK_HEADER.icon}
      />

      <div className="grid grid-cols-[0.75rem_var(--grid-template-columns-structure)_auto_0.75rem] gap-x-3">
        {rows.map((row) => (
          <ActualisationRow
            key={row.id}
            row={row}
            deadlineLabel={deadlineLabel}
            isDeadlinePassed={isDeadlinePassed}
          />
        ))}
      </div>

      {rows.length === 0 && (
        <p className="border-t border-default-grey px-4 py-6 text-sm text-mention-grey">
          Vous n’avez aucune actualisation de structure à mener.
        </p>
      )}

      <DashboardPagination total={total} pageParam="actualisationsPage" />
    </Block>
  );
};

const ActualisationRow = ({
  row,
  deadlineLabel,
  isDeadlinePassed,
}: ActualisationRowProps): ReactElement => (
  <div className="col-span-full grid grid-cols-subgrid items-center text-default-grey whitespace-nowrap border-b border-default-grey py-3 text-sm [&:last-child]:border-none">
    <span className="col-start-2 truncate font-bold">{row.codeBhasile}</span>
    <span className="truncate">{row.type}</span>
    <span className="truncate">{row.operateurName}</span>
    <span className="truncate">
      {buildCommuneLabel(row.communeAdministrative, row.departementAdministratif)}
    </span>
    <span className="flex items-center justify-end gap-4">
      <Badge type={isDeadlinePassed ? "error" : "yellow"}>
        {deadlineLabel}
      </Badge>
      <Link
        href={addDashboardOrigin(row.actionUrl)}
        aria-label={`Modifier les types de places de ${row.codeBhasile ?? "la structure"}`}
      >
        <span className="fr-icon-arrow-right-line text-title-blue-france" />
      </Link>
    </span>
  </div>
);

type Props = {
  user: SessionUser;
  searchParams: SearchParams;
};

type ActualisationRowProps = {
  row: OperateurActualisationRow;
  deadlineLabel: string;
  isDeadlinePassed: boolean;
};
