import { ReactElement, ReactNode } from "react";

import { ListLoader } from "@/app/components/lists/ListLoader";
import { SearchBar } from "@/app/components/SearchBar";
import { formatPlural } from "@/app/utils/string.util";
import { PageHeader } from "@/components/PageHeader";
import { LIST_NAVIGATION_KEY } from "@/constants";
import {
  ACCESS_MANAGEMENT_PAGE,
  OPERATEUR_ACCESS_PAGE,
} from "@/lib/casl/pages";
import { AccountStatus } from "@/types/agent.type";
import { FILTER_KEYS, FilterKey } from "@/types/filters.type";
import { ListColumn } from "@/types/ListColumn";

import { AccountsTable } from "./AccountsTable";
import { AccountStatusTags } from "./AccountStatusTags";
import { AccountType, AccountTypeTabs } from "./AccountTypeTabs";

export const AccountsList = ({
  type,
  unassignedCount,
  status,
  statusCounts,
  statusLabels,
  totalAccounts,
  columns,
  subTabs,
  intro,
  children,
}: Props): ReactElement => (
  <div className="h-full w-full flex flex-col">
    <PageHeader
      title="Paramètres"
      titleId="acces-titre"
      tabs={<AccountTypeTabs active={type} unassignedCount={unassignedCount} />}
      menuActions={CREATE_ACTIONS}
      disabledFilters={
        type === "en-attente" ? [...FILTER_KEYS] : ACCOUNT_DISABLED_FILTERS
      }
    />
    <div className="flex flex-wrap gap-4 justify-between items-center py-3.5 px-6">
      <div className="flex flex-wrap items-center gap-4 min-h-10">
        {subTabs}
        {statusCounts && (
          <AccountStatusTags
            status={status ?? null}
            statusCounts={statusCounts}
            labels={statusLabels}
          />
        )}
        {intro}
      </div>
      <div className="flex items-center gap-2">
        <SearchBar placeholder="Nom ou email" inputId="acces-search" />
        <p className="pl-3 text-mention-grey mb-0 min-w-24 text-right">
          {formatPlural(totalAccounts, "entrée")}
        </p>
      </div>
    </div>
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

const CREATE_ACTIONS = [
  {
    label: "Créer un compte « Services de l’État »",
    href: `${ACCESS_MANAGEMENT_PAGE}/ajout`,
  },
  {
    label: "Créer un compte « Opérateur »",
    href: `${OPERATEUR_ACCESS_PAGE}/ajout`,
  },
];

const ACCOUNT_DISABLED_FILTERS: FilterKey[] = ["operateurs", "types"];

type Props = {
  type: AccountType;
  unassignedCount: number;
  status?: AccountStatus | null;
  statusCounts?: Record<AccountStatus, number>;
  statusLabels?: Partial<Record<AccountStatus, string>>;
  totalAccounts: number;
  columns: ListColumn[];
  subTabs?: ReactNode;
  intro?: ReactNode;
  children: ReactElement[];
};
