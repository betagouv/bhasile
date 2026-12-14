import {
  OperateurUserApiCreate,
  OperateurUserApiUpdate,
} from "@/schemas/api/operateur-user.schema";

import { sendAccountsRequest } from "./useAgents";

export const useOperateurUsers = () => {
  const addOperateurUser = async (
    operateurUser: OperateurUserApiCreate
  ): Promise<void> => {
    await sendAccountsRequest("/api/operateur-users", "POST", operateurUser);
  };

  const updateOperateurUserAccess = async (
    id: number,
    access: OperateurUserApiUpdate
  ): Promise<void> => {
    await sendAccountsRequest(`/api/operateur-users/${id}`, "PUT", access);
  };

  return { addOperateurUser, updateOperateurUserAccess };
};
