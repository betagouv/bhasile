import { getApiTokenValue } from "@/app/api/api-tokens/api-token.service";
import { ApiTokenName } from "@/generated/prisma/enums";
import { postToDemarchesNumeriques } from "@/lib/demarches-numeriques";

const PAGE_SIZE = 100;

const getDaysAgo = (days: number): Date =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000);

/* Le rattachement se fait sur l'id stable, le libellé n'est là que pour lisibilité. */
export type DNFieldDescriptor = {
  id: string;
  label: string;
};

export type DNField = {
  champDescriptorId: string;
  columns: { stringValue: string | null }[];
};

/* La valeur est lue sur la colonne et non sur le champ : `Champ.stringValue`
 * renvoie une date localisée (« 10 août 2026 »), la colonne la valeur brute. */
export const FIELD_FRAGMENT = `champs {
  champDescriptorId
  columns {
    stringValue
  }
}`;

// L'API renvoie `Dossier.number` en Int, pas en String.
export type DNDossierNode = {
  number: number;
};

type DNResponse<TNode extends DNDossierNode> = {
  data?: {
    demarche: {
      dossiers: {
        pageInfo: {
          endCursor: string;
          hasNextPage: boolean;
        };
        nodes: TNode[];
      };
    };
  };
  errors?: { message: string }[];
};

export type DNDossierState =
  "accepte" | "en_construction" | "en_instruction" | "refuse" | "sans_suite";

export const DEFAULT_WINDOW_TO_FETCH_DAYS = 7;

type FetchAllDossiersOptions = {
  demarcheNumber: number;
  champsFragment: string;
  label: string;
  windowToFetchDays?: number | null;
  state?: DNDossierState;
};

const resolveUpdatedSince = ({
  windowToFetchDays,
}: FetchAllDossiersOptions): Date | undefined => {
  const days =
    windowToFetchDays === undefined
      ? DEFAULT_WINDOW_TO_FETCH_DAYS
      : windowToFetchDays;

  if (days === null) {
    return undefined;
  }

  if (!Number.isInteger(days) || days <= 0) {
    throw new Error(
      `❌ Fenêtre invalide : ${days}. Attendu un nombre entier de jours > 0, ou null pour tout récupérer.`
    );
  }

  return getDaysAgo(days);
};

const getQuery = (options: FetchAllDossiersOptions, after?: string) => {
  const { demarcheNumber, champsFragment, state } = options;
  const updatedSince = resolveUpdatedSince(options);

  const filters = [
    `first: ${PAGE_SIZE}`,
    after ? `after: "${after}"` : "",
    updatedSince ? `updatedSince: "${updatedSince.toISOString()}"` : "",
    state ? `state: ${state}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `
{
	demarche(number: ${demarcheNumber}) {
		id
		title
		dossiers (${filters}) {
			pageInfo {
				endCursor
				hasNextPage
			}
			nodes {
				number
				${champsFragment}
			}
		}
	}
}
`;
};

const fetchDossiersPage = async <TNode extends DNDossierNode>(
  token: string,
  options: FetchAllDossiersOptions,
  after?: string
): Promise<DNResponse<TNode>> => {
  const result = await postToDemarchesNumeriques(
    token,
    getQuery(options, after)
  );

  if (!result.ok) {
    throw new Error(
      `❌ Démarche Numérique a répondu ${result.status} ${result.statusText}`
    );
  }

  return result.json();
};

export const fetchAllDossiers = async <TNode extends DNDossierNode>(
  options: FetchAllDossiersOptions
): Promise<TNode[]> => {
  const token = await getApiTokenValue(ApiTokenName.DEMARCHES_NUMERIQUES);
  if (!token) {
    throw new Error(
      "❌ Token Démarche Numérique absent du cockpit admin et de DEMARCHES_NUMERIQUES_TOKEN"
    );
  }

  let hasNextPage: boolean | null = null;
  let endCursor: string | undefined = undefined;
  const nodes: TNode[] = [];
  let index = 1;

  const updatedSince = resolveUpdatedSince(options);
  console.log(
    updatedSince
      ? `🗓️ Fenêtre : dossiers modifiés depuis le ${updatedSince.toLocaleDateString("fr-FR")}`
      : "🗓️ Fenêtre : aucune, tous les dossiers sont récupérés"
  );

  while (hasNextPage !== false) {
    console.log(
      "📃 Récupération de la page",
      index,
      `des ${options.label} depuis Démarche Numérique`
    );
    const response: DNResponse<TNode> = await fetchDossiersPage<TNode>(
      token,
      options,
      endCursor
    );

    if (response.errors?.length || !response.data) {
      throw new Error(
        `❌ Erreur GraphQL : ${response.errors?.map((error) => error.message).join(", ") ?? "réponse vide"}`
      );
    }

    const { pageInfo, nodes: pageNodes } = response.data.demarche.dossiers;
    hasNextPage = pageInfo.hasNextPage;
    endCursor = pageInfo.endCursor;
    index++;
    nodes.push(...pageNodes);
  }

  return nodes;
};

export const getFieldValue = (
  fields: DNField[],
  descriptor: DNFieldDescriptor
): string =>
  fields.find((field) => field.champDescriptorId === descriptor.id)?.columns[0]
    ?.stringValue || "";

export const cleanDate = (dateValue: string): Date | null => {
  if (!dateValue) {
    return null;
  }

  const date = new Date(dateValue);

  if (isNaN(date.getTime())) {
    return null;
  }

  const year = date.getFullYear();

  if (year < 1900 || year > 2100) {
    return null;
  }

  return date;
};
