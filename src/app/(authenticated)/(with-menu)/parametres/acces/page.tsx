import Button from "@codegouvfr/react-dsfr/Button";
import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getAgentsList } from "@/app/api/agents/agent.service";
import { ListLoader } from "@/app/components/lists/ListLoader";
import { SearchBar } from "@/app/components/SearchBar";
import {
  getFirstParam,
  getPageParam,
  parseAccountStatus,
  parseAgentColumn,
  parseSortDirection,
  SearchParams,
} from "@/app/utils/search-params.util";
import { formatPlural } from "@/app/utils/string.util";
import { PageHeader } from "@/components/PageHeader";
import { LIST_NAVIGATION_KEY } from "@/constants";
import { canManageAgents } from "@/lib/casl";
import { ACCESS_MANAGEMENT_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";
import { AgentsQuery } from "@/types/agent.type";

import { AccountsTable } from "./_components/AccountsTable";
import { AccountStatusTags } from "./_components/AccountStatusTags";
import { AccountTypeTabs } from "./_components/AccountTypeTabs";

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
    page: getPageParam(params, "page"),
    search: getFirstParam(params.search),
    status: parseAccountStatus(getFirstParam(params.status)),
    departements: getFirstParam(params.departements),
    column: parseAgentColumn(getFirstParam(params.column)),
    direction: parseSortDirection(getFirstParam(params.direction)),
  };
  const { agents, totalAgents, statusCounts } = await getAgentsList(query);

  return (
    <div className="h-full w-full flex flex-col">
      <PageHeader
        title="Paramètres"
        titleId="acces-titre"
        tabs={<AccountTypeTabs />}
        disabledFilters={["operateurs", "types"]}
      />
      <div className="flex flex-wrap gap-4 justify-between items-center py-3.5 px-6">
        <div className="flex flex-wrap items-center gap-4">
          <Button
            iconId="fr-icon-add-line"
            size="small"
            linkProps={{ href: `${ACCESS_MANAGEMENT_PAGE}/ajout` }}
          >
            Créer un compte
          </Button>
          <AccountStatusTags
            status={query.status}
            statusCounts={statusCounts}
          />
        </div>
        <div className="flex items-center gap-2">
          <SearchBar placeholder="Nom ou email" inputId="acces-search" />
          <p className="pl-3 text-mention-grey mb-0 min-w-24 text-right">
            {formatPlural(totalAgents, "entrée")}
          </p>
        </div>
      </div>
      <ListLoader
        fetchStateName={LIST_NAVIGATION_KEY}
        itemCount={agents.length}
        entityName="compte"
      >
        <AccountsTable
          agents={agents}
          totalAgents={totalAgents}
          ariaLabelledBy="acces-titre"
        />
      </ListLoader>
    </div>
  );
}
