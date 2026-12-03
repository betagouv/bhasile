import { UnassignedAccountApiUpdate } from "@/schemas/api/unassigned-account.schema";

import { sendAccountsRequest } from "./useAgents";

export const useUnassignedAccounts = () => {
  const updateUnassignedAccount = async (
    id: number,
    update: UnassignedAccountApiUpdate
  ): Promise<void> => {
    await sendAccountsRequest(`/api/users/${id}`, "PUT", update);
  };

  return { updateUnassignedAccount };
};
