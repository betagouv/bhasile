import { ReactElement, ReactNode } from "react";

import { ListLoader } from "@/app/components/lists/ListLoader";
import { SearchBar } from "@/app/components/SearchBar";
import { formatPlural } from "@/app/utils/string.util";
import { PageHeader } from "@/components/PageHeader";
import { LIST_NAVIGATION_KEY } from "@/constants";
import { AccountStatus } from "@/types/agent.type";
import { ListColumn } from "@/types/ListColumn";

import { AccountActions } from "./AccountActions";
import { AccountsTable } from "./AccountsTable";
import { AccountType, AccountTypeTabs } from "./AccountTypeTabs";

export const AccountsList = ({
  type,
  unassignedCount,
  createHref,
  status,
  statusCounts,
  totalAccounts,
  columns,
  subTabs,
  intro,
  children,
}: Props): ReactElement => {
  const actions =
    createHref && statusCounts ? (
      <AccountActions
        createHref={createHref}
        status={status ?? null}
        statusCounts={statusCounts}
      />
    ) : null;

  return (
    <div className="h-full w-full flex flex-col">
      <PageHeader
        title="Paramètres"
        titleId="acces-titre"
        tabs={
          <AccountTypeTabs active={type} unassignedCount={unassignedCount} />
        }
        withFilters={type !== "en-attente"}
        disabledFilters={["operateurs", "types"]}
      />
      <div className="flex flex-wrap gap-4 justify-between items-center py-3.5 px-6">
        {subTabs ?? actions ?? intro}
        <div className="flex items-center gap-2">
          <SearchBar placeholder="Nom ou email" inputId="acces-search" />
          <p className="pl-3 text-mention-grey mb-0 min-w-24 text-right">
            {formatPlural(totalAccounts, "entrée")}
          </p>
        </div>
      </div>
      {subTabs && actions && <div className="pb-3.5 px-6">{actions}</div>}
      <ListLoader
        fetchStateName={LIST_NAVIGATION_KEY}
        itemCount={children.length}
        entityName="compte"
      >
        <AccountsTable
          columns={columns}
          totalAccounts={totalAccounts}
          ariaLabelledBy="acces-titre"
        >
          {children}
        </AccountsTable>
      </ListLoader>
    </div>
  );
};

type Props = {
  type: AccountType;
  unassignedCount: number;
  createHref?: string;
  status?: AccountStatus | null;
  statusCounts?: Record<AccountStatus, number>;
  totalAccounts: number;
  columns: ListColumn[];
  subTabs?: ReactNode;
  intro?: ReactNode;
  children: ReactElement[];
};
