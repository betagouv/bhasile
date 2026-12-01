import { cache } from "react";

import { getContactStructuresByEmail } from "@/app/api/contacts/contact.service";
import { DomainError } from "@/app/utils/domain-error.util";
import { paginateWithTotal, sortRows } from "@/app/utils/list.util";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import {
  UnassignedAccountsList,
  UnassignedAccountsQuery,
} from "@/types/unassigned-account.type";

import {
  countUnassignedAccounts,
  findUnassignedAccounts,
  findUserAccountByEmail,
  upsertUser,
} from "./user.repository";
import {
  isUnassignedAccount,
  matchesAccountSearch,
  normalizeEmail,
  sortValueForUnassignedAccountColumn,
  toUnassignedAccountApiRead,
} from "./user.util";

export const createOrUpdateUser = async ({
  name,
  email,
}: CreateOrUpdateUserArgs): Promise<string | null> => {
  return upsertUser({ name, email: normalizeEmail(email) });
};

export const getAttachableAccount = async (
  email: string
): Promise<{ id: number } | null> => {
  const account = await findUserAccountByEmail(email);
  if (account && !isUnassignedAccount(account)) {
    throw new DomainError(
      `Un compte existe déjà pour ${email} : retrouvez-le dans la liste`,
      409
    );
  }
  return account;
};

export const getUnassignedAccountsList = cache(
  async ({
    page,
    search,
    column,
    direction,
  }: UnassignedAccountsQuery): Promise<UnassignedAccountsList> => {
    const accounts = await findUnassignedAccounts();
    const contactStructures = await getContactStructuresByEmail(
      accounts.map(({ email }) => email)
    );
    const matchingAccounts = accounts
      .map((account) =>
        toUnassignedAccountApiRead(
          account,
          contactStructures.get(account.email) ?? []
        )
      )
      .filter((account) => matchesAccountSearch(account, search));
    const sorted = sortRows(
      matchingAccounts,
      (account) =>
        sortValueForUnassignedAccountColumn(
          account,
          column ?? "lastConnection"
        ),
      (account) => ({ value: account.email, kind: "text" }),
      direction ?? (column ? "asc" : "desc")
    );
    const { total, rows } = paginateWithTotal(sorted, page, DEFAULT_PAGE_SIZE);

    return { accounts: rows, totalAccounts: total };
  }
);

export const countUnassigned = cache(countUnassignedAccounts);

type CreateOrUpdateUserArgs = {
  name: string;
  email: string;
};
