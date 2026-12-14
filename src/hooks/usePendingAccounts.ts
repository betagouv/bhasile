import { PendingAccountApiUpdate } from "@/schemas/api/pending-account.schema";

import { sendAccountsRequest } from "./useAgents";

export const usePendingAccounts = () => {
  const updatePendingAccount = async (
    id: number,
    update: PendingAccountApiUpdate
  ): Promise<void> => {
    await sendAccountsRequest(`/api/users/${id}`, "PUT", update);
  };

  return { updatePendingAccount };
};
