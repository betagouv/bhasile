import { getPerimeterOrThrow } from "@/app/api/perimeters/perimeter.service";
import {
  getPerimeterDepartementNumeros,
  toPerimeterApiRead,
} from "@/app/api/perimeters/perimeter.util";
import { createAgentAccessEvent } from "@/app/api/user-actions/user-action.service";
import { deactivateUser } from "@/app/api/users/user.repository";
import { getAttachableAccount } from "@/app/api/users/user.service";
import {
  countByStatus,
  getAccountStatus,
  matchesAccountSearch,
} from "@/app/api/users/user.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { paginateWithTotal, sortRows } from "@/app/utils/list.util";
import { getNow } from "@/app/utils/now.util";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { AgentApiCreate, AgentApiUpdate } from "@/schemas/api/agent.schema";
import { AgentApiRead, AgentsList, AgentsQuery } from "@/types/agent.type";
import {
  describeAgentAccess,
  UNASSIGNED_STATUS_LABELS,
} from "@/utils/agent.util";
import { matchesFilters, parseFilters } from "@/utils/filters.util";

import {
  activateAgent,
  createActivatedAgent,
  findAgentById,
  findAgents,
} from "./agent.repository";
import { sortValueForAgentColumn } from "./agent.util";

export const getAgentsList = async ({
  page,
  search,
  status,
  departements,
  column,
  direction,
}: AgentsQuery): Promise<AgentsList> => {
  const agents = await findAgents();
  const { departementList } = parseFilters({ departements });
  const matchingAgents = agents
    .filter((agent) =>
      matchesFilters(
        { departements: getPerimeterDepartementNumeros(agent.perimeter) },
        { departementList, operateurList: [], typeList: [] }
      )
    )
    .map(toAgentApiRead)
    .filter((agent) => matchesAccountSearch(agent, search));
  const sorted = sortRows(
    matchingAgents.filter((agent) => !status || agent.status === status),
    (agent) => sortValueForAgentColumn(agent, column),
    (agent) => ({ value: agent.email, kind: "text" }),
    direction ?? "asc"
  );
  const { total, rows } = paginateWithTotal(sorted, page, DEFAULT_PAGE_SIZE);

  return {
    agents: rows,
    totalAgents: total,
    statusCounts: countByStatus(matchingAgents),
  };
};

export const getAgent = async (id: number): Promise<AgentApiRead | null> => {
  const agent = await findAgentById(id);
  return agent ? toAgentApiRead(agent) : null;
};

export const addAgent = async (
  { email, perimeterId }: AgentApiCreate,
  method: string
): Promise<void> => {
  const account = await getAttachableAccount(email);
  const perimeter = await getPerimeterOrThrow(perimeterId);
  const id = account
    ? await attachAgent(account.id, perimeter.id)
    : (await createActivatedAgent(email, perimeter.id)).id;

  await createAgentAccessEvent(method, {
    targetUserId: String(id),
    from: account
      ? UNASSIGNED_STATUS_LABELS[account.status]
      : "Absent de Bhasile",
    to: describeAgentAccess("ACTIVATED", perimeter),
  });
};

export const updateAgentAccess = async (
  id: number,
  input: AgentApiUpdate,
  method: string
): Promise<void> => {
  const agent = await findAgentById(id);
  if (!agent) {
    throw new DomainError("Agent introuvable", 404);
  }
  const status = getAccountStatus(agent);
  if (input.status === "DEACTIVATED" && status === "DEACTIVATED") {
    throw new DomainError("Ce compte est déjà désactivé", 409);
  }
  const from = describeAgentAccess(status, agent.perimeter);
  const to = await applyAccessUpdate(id, input, agent.perimeter);

  await createAgentAccessEvent(method, {
    targetUserId: String(id),
    from,
    to,
  });
};

const applyAccessUpdate = async (
  id: number,
  input: AgentApiUpdate,
  currentPerimeter: { name: string } | null
): Promise<string> => {
  if (input.status === "ACTIVATED") {
    const perimeter = await getPerimeterOrThrow(input.perimeterId);
    await activateAgent(id, perimeter.id);
    return describeAgentAccess("ACTIVATED", perimeter);
  }
  await deactivateUser(id, getNow());
  return describeAgentAccess("DEACTIVATED", currentPerimeter);
};

const attachAgent = async (
  id: number,
  perimeterId: number
): Promise<number> => {
  await activateAgent(id, perimeterId);
  return id;
};

const toAgentApiRead = (agent: AgentDbRead): AgentApiRead => ({
  id: agent.id,
  email: agent.email,
  name: agent.name,
  status: getAccountStatus(agent),
  perimeter: agent.perimeter ? toPerimeterApiRead(agent.perimeter) : null,
  lastConnection: agent.lastConnection?.toISOString() ?? null,
});

type AgentDbRead = NonNullable<Awaited<ReturnType<typeof findAgentById>>>;
