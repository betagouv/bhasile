import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getAgentsList } from "@/app/api/agents/agent.service";
import { countUnassigned } from "@/app/api/users/user.service";
import {
  getAccountsQueryParams,
  getFirstParam,
  parseAgentColumn,
  SearchParams,
} from "@/app/utils/search-params.util";
import { canManageAgents } from "@/lib/casl";
import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";
import { AgentsQuery } from "@/types/agent.type";
import { ListColumn } from "@/types/ListColumn";
import { formatPerimeterAttachment } from "@/utils/perimeter.util";

import { AccountRow } from "./_components/AccountRow";
import { AccountsList } from "./_components/AccountsList";

export default async function Acces({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const params = await searchParams;
  const query: AgentsQuery = {
    ...getAccountsQueryParams(params),
    column: parseAgentColumn(getFirstParam(params.column)),
  };
  const [{ agents, totalAgents, statusCounts }, unassignedCount] =
    await Promise.all([getAgentsList(query), countUnassigned()]);

  return (
    <AccountsList
      type="agents"
      unassignedCount={unassignedCount}
      createHref={`${ACCESS_MANAGEMENT_PAGE}/ajout`}
      status={query.status}
      statusCounts={statusCounts}
      totalAccounts={totalAgents}
      columns={COLUMNS}
    >
      {agents.map((agent) => (
        <AccountRow
          key={agent.id}
          account={agent}
          href={`${ACCESS_MANAGEMENT_PAGE}/${agent.id}`}
          cells={[
            agent.perimeter ? formatPerimeterAttachment(agent.perimeter) : "—",
          ]}
          canExamine
        />
      ))}
    </AccountsList>
  );
}

const COLUMNS: ListColumn[] = [
  { label: "Nom", column: "name", orderBy: true },
  { label: "Email", column: "email", orderBy: true },
  { label: "Rattachement", column: "perimeter", orderBy: true },
];
