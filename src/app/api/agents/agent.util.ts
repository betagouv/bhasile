import { SortKind, SortValue } from "@/app/utils/list.util";
import { normalizeWords } from "@/app/utils/string.util";
import { GrantScope } from "@/generated/prisma/enums";
import {
  AccountStatus,
  AgentApiRead,
  PerimeterScope,
} from "@/types/agent.type";
import { AgentColumn } from "@/types/ListColumn";

export const matchesAgentSearch = (
  { email, name }: AgentApiRead,
  search: string | null
): boolean =>
  normalizeWords(`${email} ${name ?? ""}`).includes(
    normalizeWords(search ?? "")
  );

export const sortValueForAgentColumn = (
  agent: AgentApiRead,
  column: AgentColumn | null
): { value: SortValue; kind: SortKind } => {
  switch (column) {
    case "name":
      return { value: agent.name, kind: "text" };
    case "email":
      return { value: agent.email, kind: "text" };
    case "perimeter":
      return { value: getPerimeterSortKey(agent), kind: "text" };
    default:
      return {
        value: `${STATUS_RANKS[agent.status]}${getPerimeterSortKey(agent) ?? "9"}`,
        kind: "text",
      };
  }
};

const getPerimeterSortKey = ({ perimeter }: AgentApiRead): string | null =>
  perimeter
    ? `${perimeter.scope ? SCOPE_RANKS[perimeter.scope] : NO_ZONE_RANK}${perimeter.name}`
    : null;

const NO_ZONE_RANK = 3;

const STATUS_RANKS: Record<AccountStatus, number> = {
  PENDING: 0,
  ACTIVATED: 1,
  DEACTIVATED: 2,
};

const SCOPE_RANKS: Record<PerimeterScope, number> = {
  [GrantScope.NATIONAL]: 0,
  [GrantScope.REGION]: 1,
  [GrantScope.DEPARTEMENT]: 2,
};
