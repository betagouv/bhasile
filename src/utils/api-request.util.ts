import { ApiError, extractApiError } from "@/app/utils/api-error.util";

export const sendJsonRequest = async (
  url: string,
  method: "POST" | "PUT" | "DELETE",
  data?: unknown
): Promise<Response> => {
  const response = await fetch(url, { method, body: JSON.stringify(data) });
  if (!response.ok) {
    throw new ApiError(await extractApiError(response), response.status);
  }
  return response;
};
