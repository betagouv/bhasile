import { getRequiredApiTokenValue } from "@/app/api/api-tokens/api-token.service";
import { GrantDb, UserWithGrants } from "@/app/api/users/user.db.type";
import { getAccountStatus, toSessionGrant } from "@/app/api/users/user.util";
import { toDayKey } from "@/app/utils/date.util";
import { ApiTokenName, GrantScope } from "@/generated/prisma/enums";
import { postToBrevo } from "@/lib/brevo";

const BATCH_SIZE = 500;
const AGENT_STATUT = "Agent";
const OPERATEUR_STATUT = "Opérateur";

export type BrevoContact = {
  email: string;
  attributes: {
    DEPARTEMENT: string;
    STATUT: string;
    PERIMETRE: string;
    LAST_LOGIN: string;
    CREATION_COMPTE: string;
    ACTIVE_USER: boolean;
    NOM_OPERATEUR: string;
  };
};

export type BrevoUser = Pick<
  UserWithGrants,
  "isActivated" | "deactivatedAt" | "perimeter" | "operateurId" | "grants"
> & {
  email: string;
  lastConnection: Date | null;
  createdAt: Date;
  operateur: { name: string } | null;
};

export const toBrevoContact = (user: BrevoUser): BrevoContact => {
  const isActivated = getAccountStatus(user) === "ACTIVATED";
  const isOperateur = user.operateurId !== null;
  const grants = isOperateur ? user.grants : user.perimeter?.grants;
  const activeGrants = isActivated ? grants : undefined;

  return {
    email: user.email,
    attributes: {
      DEPARTEMENT: activeGrants ? formatDepartements(activeGrants) : "",
      STATUT: isOperateur ? OPERATEUR_STATUT : AGENT_STATUT,
      PERIMETRE: activeGrants ? getPerimeterLabel(activeGrants) : "",
      LAST_LOGIN: user.lastConnection ? toDayKey(user.lastConnection) : "",
      CREATION_COMPTE: toDayKey(user.createdAt),
      ACTIVE_USER: isActivated,
      NOM_OPERATEUR: user.operateur?.name ?? "",
    },
  };
};

export const pushContactsToBrevo = async (
  contacts: BrevoContact[]
): Promise<void> => {
  const apiKey = await getRequiredApiTokenValue(ApiTokenName.BREVO);

  const listId = Number(process.env.BREVO_USERS_LIST_ID);
  if (!process.env.BREVO_USERS_LIST_ID || !Number.isInteger(listId)) {
    throw new Error(
      "❌ BREVO_USERS_LIST_ID n'est pas défini ou n'est pas un entier"
    );
  }

  for (let start = 0; start < contacts.length; start += BATCH_SIZE) {
    const batch = contacts.slice(start, start + BATCH_SIZE);

    await postToBrevo(apiKey, "/contacts/import", {
      listIds: [listId],
      updateExistingContacts: true,
      emptyContactsAttributes: false,
      jsonBody: batch,
    });

    console.log(
      `📤 ${batch.length} contacts envoyés à la liste Brevo ${listId}`
    );
  }
};

const formatDepartements = (grants: GrantDb[]): string =>
  grants
    .flatMap((grant) => toSessionGrant(grant).departementNumeros)
    .sort()
    .join(", ");

const getPerimeterLabel = (grants: GrantDb[]): string =>
  grants.length === 0 ? "National" : grants.map(getGrantLabel).join(", ");

const getGrantLabel = ({
  scope,
  region,
  departement,
  structure,
}: GrantDb): string =>
  scope === GrantScope.NATIONAL
    ? "National"
    : (region?.name ?? departement?.name ?? structure?.codeBhasile ?? "");
