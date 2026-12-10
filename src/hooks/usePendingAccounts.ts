import { PendingAccountApiUpdate } from "@/schemas/api/pending-account.schema";
import { sendJsonRequest } from "@/utils/api-request.util";

export const usePendingAccounts = () => {
  const updatePendingAccount = async (
    id: number,
    update: PendingAccountApiUpdate
  ): Promise<void> => {
    await sendJsonRequest(`/api/users/${id}`, "PUT", update);
  };

  return { updatePendingAccount };
};
