import { ApiError, extractApiError } from "@/app/utils/api-error.util";
import { ApiTokenName } from "@/generated/prisma/enums";
import { ApiTokenApiWrite } from "@/schemas/api/api-token.schema";
import { ApiTokenFormValues } from "@/schemas/forms/base/api-token.schema";

const sendApiTokenRequest = async (
  name: ApiTokenName,
  method: "PUT" | "DELETE",
  data?: ApiTokenApiWrite
): Promise<void> => {
  const response = await fetch(`/api/api-tokens/${name}`, {
    method,
    body: data && JSON.stringify(data),
  });
  if (!response.ok) {
    throw new ApiError(await extractApiError(response), response.status);
  }
};

export const useApiTokens = () => {
  const saveApiToken = (
    name: ApiTokenName,
    { value, expiresAt }: ApiTokenFormValues
  ): Promise<void> =>
    sendApiTokenRequest(name, "PUT", { value, expiresAt: expiresAt || null });

  const deleteApiToken = (name: ApiTokenName): Promise<void> =>
    sendApiTokenRequest(name, "DELETE");

  return { saveApiToken, deleteApiToken };
};
