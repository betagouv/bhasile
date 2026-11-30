import { cache } from "react";

import { getContactEmails } from "@/app/api/contacts/contact.service";
import { getPerimeterOrThrow } from "@/app/api/perimeters/perimeter.service";
import {
  getPerimeterDepartementNumeros,
  toPerimeterApiRead,
} from "@/app/api/perimeters/perimeter.util";
import { createAgentAccessEvent } from "@/app/api/user-actions/user-action.service";
import { findUserIdByEmail } from "@/app/api/users/user.repository";
import { getAccountStatus } from "@/app/api/users/user.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { paginateWithTotal, sortRows } from "@/app/utils/list.util";
import { getNow } from "@/app/utils/now.util";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { AgentApiCreate, AgentApiUpdate } from "@/schemas/api/agent.schema";
import {
  AccountStatus,
  AgentApiRead,
  AgentsList,
  AgentsQuery,
} from "@/types/agent.type";
import { describeAgentAccess } from "@/utils/agent.util";
import { matchesFilters, parseFilters } from "@/utils/filters.util";

import {
  activateAgent,
  createActivatedAgent,
  deactivateAgent,
  findAgentById,
  findAgents,
} from "./agent.repository";
import { matchesAgentSearch, sortValueForAgentColumn } from "./agent.util";

export const getAgentsList = cache(
  async ({
    page,
    search,
    status,
    departements,
    column,
    direction,
  }: AgentsQuery): Promise<AgentsList> => {
    const agents = await excludePendingContacts(await findAgents());
    const { departementList } = parseFilters({ departements });
    const matchingAgents = agents
      .filter((agent) =>
        matchesFilters(
          {
            departements: agent.perimeter
              ? getPerimeterDepartementNumeros(agent.perimeter)
              : undefined,
          },
          { departementList, operateurList: [], typeList: [] }
        )
      )
      .map(toAgentApiRead)
      .filter((agent) => matchesAgentSearch(agent, search));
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
  }
);

export const getAgent = async (id: number): Promise<AgentApiRead | null> => {
  const agent = await findAgentById(id);
  if (!agent || (await excludePendingContacts([agent])).length === 0) {
    return null;
  }
  return toAgentApiRead(agent);
};

export const addAgent = async (
  { email, perimeterId }: AgentApiCreate,
  method: string
): Promise<void> => {
  if (await findUserIdByEmail(email)) {
    throw new DomainError(
      `Un compte existe déjà pour ${email} : retrouvez-le dans la liste`,
      409
    );
  }
  const perimeter = await getPerimeterOrThrow(perimeterId);
  const { id } = await createActivatedAgent(email, perimeter.id);

  createAgentAccessEvent(method, {
    targetUserId: String(id),
    from: "Absent de Bhasile",
    to: describeAgentAccess("ACTIVATED", perimeter),
  });
};

export const updateAgentAccess = async (
  id: number,
  input: AgentApiUpdate,
  method: string
): Promise<void> => {
  const agent = await findAgentById(id);
  if (!agent || (await excludePendingContacts([agent])).length === 0) {
    throw new DomainError("Agent introuvable", 404);
  }
  const status = getAccountStatus(agent);
  if (input.status === "DEACTIVATED" && status !== "ACTIVATED") {
    throw new DomainError("Seul un agent actif peut être désactivé", 409);
  }
  const from = describeAgentAccess(status, agent.perimeter);
  const to = await applyAccessUpdate(id, input, agent.perimeter);

  createAgentAccessEvent(method, { targetUserId: String(id), from, to });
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
  await deactivateAgent(id, getNow());
  return describeAgentAccess("DEACTIVATED", currentPerimeter);
};

const excludePendingContacts = async <T extends AccountStatusFields>(
  users: T[]
): Promise<T[]> => {
  const isPending = (user: T) => getAccountStatus(user) === "PENDING";
  const contactEmails = await getContactEmails(
    users.filter(isPending).map(({ email }) => email)
  );
  return users.filter(
    (user) => !(isPending(user) && contactEmails.has(user.email))
  );
};

const toAgentApiRead = (agent: AgentDbRead): AgentApiRead => ({
  id: agent.id,
  email: agent.email,
  name: agent.name,
  status: getAccountStatus(agent),
  perimeter: agent.perimeter ? toPerimeterApiRead(agent.perimeter) : null,
  lastConnection: agent.lastConnection?.toISOString() ?? null,
});

const countByStatus = (
  agents: AgentApiRead[]
): Record<AccountStatus, number> => ({
  PENDING: agents.filter(({ status }) => status === "PENDING").length,
  ACTIVATED: agents.filter(({ status }) => status === "ACTIVATED").length,
  DEACTIVATED: agents.filter(({ status }) => status === "DEACTIVATED").length,
});

type AgentDbRead = NonNullable<Awaited<ReturnType<typeof findAgentById>>>;

type AccountStatusFields = {
  email: string;
  isActivated: boolean;
  deactivatedAt: Date | null;
};
