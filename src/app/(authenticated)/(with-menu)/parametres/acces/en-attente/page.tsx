import { notFound } from "next/navigation";
import { ReactElement } from "react";

import {
  countUnassigned,
  getUnassignedAccountsList,
} from "@/app/api/users/user.service";
import {
  getAccountsQueryParams,
  getFirstParam,
  parseUnassignedAccountColumn,
  SearchParams,
} from "@/app/utils/search-params.util";
import { canManageAgents } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { ListColumn } from "@/types/ListColumn";

import { AccountsList } from "../_components/AccountsList";
import { UnassignedAccountRow } from "../_components/UnassignedAccountRow";

export default async function AccesEnAttente({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const params = await searchParams;
  const { page, search, direction } = getAccountsQueryParams(params);
  const [{ accounts, totalAccounts }, unassignedCount] = await Promise.all([
    getUnassignedAccountsList({
      page,
      search,
      direction,
      column: parseUnassignedAccountColumn(getFirstParam(params.column)),
    }),
    countUnassigned(),
  ]);

  return (
    <AccountsList
      type="en-attente"
      unassignedCount={unassignedCount}
      totalAccounts={totalAccounts}
      columns={COLUMNS}
      intro={
        <p className="mb-0 text-mention-grey">
          Utilisateurs connectés à Bhasile sans accès : affectez-les à un
          service de l’État ou à un opérateur.
        </p>
      }
    >
      {accounts.map((account) => (
        <UnassignedAccountRow key={account.id} account={account} />
      ))}
    </AccountsList>
  );
}

const COLUMNS: ListColumn[] = [
  { label: "Nom", column: "name", orderBy: true },
  { label: "Email", column: "email", orderBy: true },
  {
    label: "Contact de structure",
    column: "contact",
    orderBy: true,
    centered: true,
  },
  { label: "Dernière connexion", column: "lastConnection", orderBy: true },
  { label: "Affecter", column: "assignment", orderBy: false },
];
