import { cache } from "react";

import { getContactStructuresByEmail } from "@/app/api/contacts/contact.service";
import {
  createAgentAccessEvent,
  createOperateurAccessEvent,
} from "@/app/api/user-actions/user-action.service";
import { DomainError } from "@/app/utils/domain-error.util";
import { paginateWithTotal, sortRows } from "@/app/utils/list.util";
import { getNow } from "@/app/utils/now.util";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import {
  PendingAccountsList,
  PendingAccountsQuery,
  UnassignedAccountStatus,
} from "@/types/pending-account.type";
import { UNASSIGNED_STATUS_LABELS } from "@/utils/agent.util";

import {
  countPendingAccounts,
  deactivateUser,
  findPendingAccountById,
  findPendingAccounts,
  findUserAccountByEmail,
  upsertUser,
} from "./user.repository";
import {
  countByStatus,
  getAccountStatus,
  isUnassignedAccount,
  matchesAccountSearch,
  normalizeEmail,
  sortValueForPendingAccountColumn,
  toPendingAccountApiRead,
} from "./user.util";

export const createOrUpdateUser = async ({
  name,
  email,
}: CreateOrUpdateUserArgs): Promise<string | null> => {
  return upsertUser({ name, email: normalizeEmail(email) });
};

export const getAttachableAccount = async (
  email: string
): Promise<{ id: number; status: UnassignedAccountStatus } | null> => {
  const account = await findUserAccountByEmail(email);
  if (!account) {
    return null;
  }
  const status = getAccountStatus(account);
  if (status === "ACTIVATED" || !isUnassignedAccount(account)) {
    throw new DomainError(
      `Un compte existe déjà pour ${email} : retrouvez-le dans la liste`,
      409
    );
  }
  return { id: account.id, status };
};

export const refusePendingAccount = async (
  id: number,
  method: string
): Promise<void> => {
  const account = await findPendingAccountById(id);
  if (!account) {
    throw new DomainError("Utilisateur en attente introuvable", 404);
  }
  await deactivateUser(id, getNow());

  const createAccessEvent =
    account.operateurId === null
      ? createAgentAccessEvent
      : createOperateurAccessEvent;
  await createAccessEvent(method, {
    targetUserId: String(id),
    from: UNASSIGNED_STATUS_LABELS.PENDING,
    to: UNASSIGNED_STATUS_LABELS.DEACTIVATED,
  });
};

export const getPendingAccountsList = cache(
  async ({
    page,
    search,
    status,
    column,
    direction,
  }: PendingAccountsQuery): Promise<PendingAccountsList> => {
    const accounts = await findPendingAccounts();
    const contactStructures = await getContactStructuresByEmail(
      accounts.map(({ email }) => email)
    );
    const matchingAccounts = accounts
      .map((account) =>
        toPendingAccountApiRead(
          account,
          contactStructures.get(account.email) ?? []
        )
      )
      .filter((account) => matchesAccountSearch(account, search));
    const sorted = sortRows(
      matchingAccounts.filter(
        (account) => !status || account.status === status
      ),
      (account) =>
        sortValueForPendingAccountColumn(account, column ?? "lastConnection"),
      (account) => ({ value: account.email, kind: "text" }),
      direction ?? (column ? "asc" : "desc")
    );
    const { total, rows } = paginateWithTotal(sorted, page, DEFAULT_PAGE_SIZE);

    return {
      accounts: rows,
      totalAccounts: total,
      statusCounts: countByStatus(matchingAccounts),
    };
  }
);

export const countPending = cache(countPendingAccounts);

type CreateOrUpdateUserArgs = {
  name: string;
  email: string;
};
