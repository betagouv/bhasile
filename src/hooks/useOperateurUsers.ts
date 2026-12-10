import {
  OperateurUserApiCreate,
  OperateurUserApiUpdate,
} from "@/schemas/api/operateur-user.schema";
import { sendJsonRequest } from "@/utils/api-request.util";

export const useOperateurUsers = () => {
  const addOperateurUser = async (
    operateurUser: OperateurUserApiCreate
  ): Promise<void> => {
    await sendJsonRequest("/api/operateur-users", "POST", operateurUser);
  };

  const updateOperateurUserAccess = async (
    id: number,
    access: OperateurUserApiUpdate
  ): Promise<void> => {
    await sendJsonRequest(`/api/operateur-users/${id}`, "PUT", access);
  };

  return { addOperateurUser, updateOperateurUserAccess };
};
