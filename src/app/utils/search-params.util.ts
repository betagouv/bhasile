import { PENDING_ACCOUNTS_PAGE } from "@/lib/casl/pages";
import { ACCOUNT_STATUSES, AccountStatus } from "@/types/agent.type";
import {
  AGENT_COLUMNS,
  AgentColumn,
  CPOM_COLUMNS,
  CpomColumn,
  OPERATEUR_USER_COLUMNS,
  OperateurUserColumn,
  PENDING_ACCOUNT_COLUMNS,
  PendingAccountColumn,
  STRUCTURE_COLUMNS,
  StructureColumn,
} from "@/types/ListColumn";
import { MapMode } from "@/types/structure-list.type";

export type SearchParams = { [key: string]: string | string[] | undefined };

export const getFirstParam = (
  value: string | string[] | undefined
): string | null => {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
};

export const getAccountBackHref = (
  searchParams: SearchParams,
  defaultHref: string
): string =>
  getFirstParam(searchParams.from) === "en-attente"
    ? PENDING_ACCOUNTS_PAGE
    : defaultHref;

export const getPageParam = (searchParams: SearchParams, key: string): number =>
  Number(getFirstParam(searchParams[key])) || 0;

export const deletePaginationParams = (params: URLSearchParams): void => {
  for (const key of Array.from(params.keys())) {
    if (key === "page" || key.endsWith("Page")) {
      params.delete(key);
    }
  }
};

export const setFilterParam = (
  params: URLSearchParams,
  key: string,
  values: (string | number)[]
): void => {
  if (values.length > 0) {
    params.set(key, values.join(","));
  } else {
    params.delete(key);
  }
  deletePaginationParams(params);
};

export const parseStructureColumn = (
  value: string | null
): StructureColumn | null =>
  STRUCTURE_COLUMNS.find((column) => column === value) ?? null;

export const parseCpomColumn = (value: string | null): CpomColumn | null =>
  CPOM_COLUMNS.find((column) => column === value) ?? null;

export const parseAgentColumn = (value: string | null): AgentColumn | null =>
  AGENT_COLUMNS.find((column) => column === value) ?? null;

export const parseOperateurUserColumn = (
  value: string | null
): OperateurUserColumn | null =>
  OPERATEUR_USER_COLUMNS.find((column) => column === value) ?? null;

export const parsePendingAccountColumn = (
  value: string | null
): PendingAccountColumn | null =>
  PENDING_ACCOUNT_COLUMNS.find((column) => column === value) ?? null;

export const parseAccountStatus = (
  value: string | null
): AccountStatus | null =>
  ACCOUNT_STATUSES.find((status) => status === value) ?? null;

export const getAccountsQueryParams = (params: SearchParams) => ({
  page: getPageParam(params, "page"),
  search: getFirstParam(params.search),
  status: parseAccountStatus(getFirstParam(params.status)),
  departements: getFirstParam(params.departements),
  direction: parseSortDirection(getFirstParam(params.direction)),
});

export const parseSortDirection = (
  value: string | null
): "asc" | "desc" | null => {
  if (value === "asc" || value === "desc") {
    return value;
  }
  return null;
};

// Le mode Places ne porte que sur les structures actives : l'onglet Fermées reste en mode Structures.
export const parseMapMode = (
  value: string | null,
  isClosed: boolean
): MapMode => (!isClosed && value === "places" ? "places" : "structures");
