import { notFound } from "next/navigation";
import { ReactElement } from "react";

import { getOperateurUsersList } from "@/app/api/operateur-users/operateur-user.service";
import { countUnassigned } from "@/app/api/users/user.service";
import {
  getAccountsQueryParams,
  getFirstParam,
  parseOperateurUserColumn,
  SearchParams,
} from "@/app/utils/search-params.util";
import { canManageAgents } from "@/lib/casl";
import { OPERATEUR_ACCESS_PAGE } from "@/lib/casl/pages";
import { getSessionUser } from "@/lib/next-auth/session";
import { ListColumn } from "@/types/ListColumn";
import { OperateurUsersQuery } from "@/types/operateur-user.type";
import { formatGrantTargets, formatStrongestRole } from "@/utils/grant.util";

import { AccountRow } from "../_components/AccountRow";
import { AccountsList } from "../_components/AccountsList";
import { OperateurAccountTabs } from "../_components/OperateurAccountTabs";

export default async function AccesOperateurs({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<ReactElement> {
  if (!canManageAgents(await getSessionUser())) {
    notFound();
  }
  const params = await searchParams;
  const query: OperateurUsersQuery = {
    ...getAccountsQueryParams(params),
    column: parseOperateurUserColumn(getFirstParam(params.column)),
  };
  const [
    { operateurUsers, totalOperateurUsers, statusCounts },
    unassignedCount,
  ] = await Promise.all([getOperateurUsersList(query), countUnassigned()]);

  return (
    <AccountsList
      type="operateurs"
      unassignedCount={unassignedCount}
      createHref={`${OPERATEUR_ACCESS_PAGE}/ajout`}
      status={query.status}
      statusCounts={statusCounts}
      totalAccounts={totalOperateurUsers}
      columns={COLUMNS}
      subTabs={<OperateurAccountTabs />}
    >
      {operateurUsers.map((operateurUser) => (
        <AccountRow
          key={operateurUser.id}
          account={operateurUser}
          href={`${OPERATEUR_ACCESS_PAGE}/${operateurUser.id}`}
          canExamine
          cells={[
            operateurUser.operateur.name,
            formatStrongestRole(operateurUser.grants),
            formatGrantTargets(operateurUser.grants),
          ]}
        />
      ))}
    </AccountsList>
  );
}

const COLUMNS: ListColumn[] = [
  { label: "Nom", column: "name", orderBy: true },
  { label: "Email", column: "email", orderBy: true },
  { label: "Opérateur", column: "operateur", orderBy: true },
  { label: "Rôle", column: "role", orderBy: true },
  { label: "Accès", column: "acces", orderBy: true },
];
