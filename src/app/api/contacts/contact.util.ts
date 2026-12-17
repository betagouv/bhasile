import { Contact } from "@/generated/prisma/client";
import { ContactStructure } from "@/types/contact.type";

export const getContactsApiRead = (contacts: Contact[]) => {
  return contacts?.map((contact) => ({
    ...contact,
    prenom: contact.prenom || "",
    nom: contact.nom || "",
    telephone: contact.telephone || "",
    email: contact.email || "",
    role: contact.role || "",
  }));
};

export const withContactStructures = <TUser extends { email: string }>(
  users: TUser[],
  structuresByEmail: Map<string, ContactStructure[]>,
  hasOwnAccess: (user: TUser) => boolean
): { user: TUser; contactStructures: ContactStructure[] }[] =>
  users.flatMap((user) => {
    const contactStructures = structuresByEmail.get(user.email) ?? [];
    return hasOwnAccess(user) || contactStructures.length > 0
      ? [{ user, contactStructures }]
      : [];
  });
