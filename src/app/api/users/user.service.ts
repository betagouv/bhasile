import { DomainError } from "@/app/utils/domain-error.util";

import { findUserAccountByEmail, upsertUser } from "./user.repository";
import { isUnassignedAccount, normalizeEmail } from "./user.util";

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

type CreateOrUpdateUserArgs = {
  name: string;
  email: string;
};
