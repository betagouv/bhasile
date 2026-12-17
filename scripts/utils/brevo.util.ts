import { getRequiredApiTokenValue } from "@/app/api/api-tokens/api-token.service";
import { GrantDb, UserWithGrants } from "@/app/api/users/user.db.type";
import { getAccountStatus, toSessionGrant } from "@/app/api/users/user.util";
import { toDayKey } from "@/app/utils/date.util";
import { ApiTokenName, GrantScope } from "@/generated/prisma/enums";
import { postToBrevo } from "@/lib/brevo";
import { ContactStructure } from "@/types/contact.type";

const BATCH_SIZE = 500;
const AGENT_STATUT = "Agent";
const OPERATEUR_STATUT = "Opérateur";
const CONTACT_STATUT = "Contact";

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

export const toBrevoContact = (
  user: BrevoUser,
  contactStructures: ContactStructure[] = []
): BrevoContact => {
  const isContact = !hasOwnAccess(user) && contactStructures.length > 0;
  const isActive =
    getAccountStatus(user) === "ACTIVATED" ||
    (isContact && !user.deactivatedAt);

  return {
    email: user.email,
    attributes: {
      ...(isActive ? getScopeAttributes(user, contactStructures) : NO_SCOPE),
      STATUT: getStatut(user, isContact),
      LAST_LOGIN: user.lastConnection ? toDayKey(user.lastConnection) : "",
      CREATION_COMPTE: toDayKey(user.createdAt),
      ACTIVE_USER: isActive,
      NOM_OPERATEUR: isContact
        ? joinUnique(
            contactStructures.flatMap(({ operateur }) => operateur?.name ?? [])
          )
        : (user.operateur?.name ?? ""),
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
      emptyContactsAttributes: true,
      jsonBody: batch,
    });

    console.log(
      `📤 ${batch.length} contacts envoyés à la liste Brevo ${listId}`
    );
  }
};

const NO_SCOPE = { DEPARTEMENT: "", PERIMETRE: "" };

const getStatut = (user: BrevoUser, isContact: boolean): string => {
  if (hasOwnAccess(user)) {
    return user.operateurId !== null ? OPERATEUR_STATUT : AGENT_STATUT;
  }
  return isContact ? CONTACT_STATUT : "";
};

const hasOwnAccess = (user: BrevoUser): boolean =>
  user.operateurId !== null || user.perimeter !== null;

const getScopeAttributes = (
  user: BrevoUser,
  contactStructures: ContactStructure[]
): typeof NO_SCOPE => {
  if (!hasOwnAccess(user)) {
    return {
      DEPARTEMENT: joinUnique(
        contactStructures.map(
          ({ departementAdministratif }) => departementAdministratif
        )
      ),
      PERIMETRE: joinUnique(
        contactStructures.map(({ codeBhasile }) => codeBhasile)
      ),
    };
  }
  const grants =
    user.operateurId !== null ? user.grants : user.perimeter?.grants;
  if (!grants) {
    return NO_SCOPE;
  }
  return {
    DEPARTEMENT: joinUnique(
      grants.flatMap((grant) => toSessionGrant(grant).departementNumeros)
    ),
    PERIMETRE: getPerimeterLabel(grants),
  };
};

const joinUnique = (values: string[]): string =>
  [...new Set(values)].sort().join(", ");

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
