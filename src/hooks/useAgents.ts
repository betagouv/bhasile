import { AgentApiCreate, AgentApiUpdate } from "@/schemas/api/agent.schema";
import { PerimeterApiCreate } from "@/schemas/api/perimeter.schema";
import { sendJsonRequest } from "@/utils/api-request.util";

export const useAgents = () => {
  const addPerimeter = async (
    perimeter: PerimeterApiCreate
  ): Promise<{ id: number }> =>
    (await sendJsonRequest("/api/perimeters", "POST", perimeter)).json();

  const addAgent = async (agent: AgentApiCreate): Promise<void> => {
    await sendJsonRequest("/api/agents", "POST", agent);
  };

  const updateAgentAccess = async (
    id: number,
    access: AgentApiUpdate
  ): Promise<void> => {
    await sendJsonRequest(`/api/agents/${id}`, "PUT", access);
  };

  return { addPerimeter, addAgent, updateAgentAccess };
};
