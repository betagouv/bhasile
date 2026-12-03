import { notFound } from "next/navigation";
import { ReactElement } from "react";

import {
  countPending,
  getPendingAccountsList,
} from "@/app/api/users/user.service";
import {
  getAccountsQueryParams,
  getFirstParam,
  parsePendingAccountColumn,
  SearchParams,
} from "@/app/utils/search-params.util";
import { canManageAgents } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { ListColumn } from "@/types/ListColumn";
import { UNASSIGNED_STATUS_LABELS } from "@/utils/agent.util";

import { AccountsList } from "../_components/AccountsList";
import { PendingAccountRow } from "../_components/PendingAccountRow";

export default async function AccesEnAttente({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const params = await searchParams;
  const { page, search, status, direction } = getAccountsQueryParams(params);
  const [{ accounts, totalAccounts, statusCounts }, pendingCount] =
    await Promise.all([
      getPendingAccountsList({
        page,
        search,
        status,
        direction,
        column: parsePendingAccountColumn(getFirstParam(params.column)),
      }),
      countPending(),
    ]);

  return (
    <AccountsList
      type="en-attente"
      pendingCount={pendingCount}
      status={status}
      statusCounts={statusCounts}
      statusLabels={UNASSIGNED_STATUS_LABELS}
      totalAccounts={totalAccounts}
      columns={COLUMNS}
    >
      {accounts.map((account) => (
        <PendingAccountRow key={account.id} account={account} />
      ))}
    </AccountsList>
  );
}

const COLUMNS: ListColumn[] = [
  { label: "Nom", column: "name", orderBy: true },
  { label: "Email", column: "email", orderBy: true },
  { label: "Profil", column: "profile", orderBy: true },
  { label: "Dernière connexion", column: "lastConnection", orderBy: true },
  { label: "Affecter", column: "assignment", orderBy: false },
];
