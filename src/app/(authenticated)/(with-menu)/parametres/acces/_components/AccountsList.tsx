import Button from "@codegouvfr/react-dsfr/Button";
import { ReactElement, ReactNode } from "react";

import { ListLoader } from "@/app/components/lists/ListLoader";
import { SearchBar } from "@/app/components/SearchBar";
import { formatPlural } from "@/app/utils/string.util";
import { PageHeader } from "@/components/PageHeader";
import { LIST_NAVIGATION_KEY } from "@/constants";
import { AccountStatus } from "@/types/agent.type";
import { ListColumn } from "@/types/ListColumn";

import { AccountsTable } from "./AccountsTable";
import { AccountStatusTags } from "./AccountStatusTags";
import { AccountTypeTabs } from "./AccountTypeTabs";

export const AccountsList = ({
  type,
  createHref,
  status,
  statusCounts,
  totalAccounts,
  columns,
  subTabs,
  children,
}: Props): ReactElement => (
  <div className="h-full w-full flex flex-col">
    <PageHeader
      title="Paramètres"
      titleId="acces-titre"
      tabs={<AccountTypeTabs active={type} />}
      disabledFilters={["operateurs", "types"]}
    />
    <div className="flex flex-wrap gap-4 justify-between items-center py-3.5 px-6">
      {subTabs ?? <AccountActions {...{ createHref, status, statusCounts }} />}
      <div className="flex items-center gap-2">
        <SearchBar placeholder="Nom ou email" inputId="acces-search" />
        <p className="pl-3 text-mention-grey mb-0 min-w-24 text-right">
          {formatPlural(totalAccounts, "entrée")}
        </p>
      </div>
    </div>
    {subTabs && (
      <div className="pb-3.5 px-6">
        <AccountActions {...{ createHref, status, statusCounts }} />
      </div>
    )}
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

const AccountActions = ({
  createHref,
  status,
  statusCounts,
}: Pick<Props, "createHref" | "status" | "statusCounts">): ReactElement => (
  <div className="flex flex-wrap items-center gap-4">
    <Button
      iconId="fr-icon-add-line"
      size="small"
      linkProps={{ href: createHref }}
    >
      Créer un compte
    </Button>
    <AccountStatusTags status={status} statusCounts={statusCounts} />
  </div>
);

type Props = {
  type: "agents" | "operateurs";
  createHref: string;
  status: AccountStatus | null;
  statusCounts: Record<AccountStatus, number>;
  totalAccounts: number;
  columns: ListColumn[];
  subTabs?: ReactNode;
  children: ReactElement[];
};
