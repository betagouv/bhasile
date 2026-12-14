import { ApiError, extractApiError } from "@/app/utils/api-error.util";
import { AgentApiCreate, AgentApiUpdate } from "@/schemas/api/agent.schema";
import { PerimeterApiCreate } from "@/schemas/api/perimeter.schema";

export const sendAccountsRequest = async (
  url: string,
  method: "POST" | "PUT",
  data: unknown
): Promise<Response> => {
  const response = await fetch(url, { method, body: JSON.stringify(data) });
  if (!response.ok) {
    throw new ApiError(await extractApiError(response), response.status);
  }
  return response;
};

export const useAgents = () => {
  const addPerimeter = async (
    perimeter: PerimeterApiCreate
  ): Promise<{ id: number }> =>
    (await sendAccountsRequest("/api/perimeters", "POST", perimeter)).json();

  const addAgent = async (agent: AgentApiCreate): Promise<void> => {
    await sendAccountsRequest("/api/agents", "POST", agent);
  };

  const updateAgentAccess = async (
    id: number,
    access: AgentApiUpdate
  ): Promise<void> => {
    await sendAccountsRequest(`/api/agents/${id}`, "PUT", access);
  };

  return { addPerimeter, addAgent, updateAgentAccess };
};
