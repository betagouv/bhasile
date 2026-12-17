import { ContactApiType } from "@/schemas/api/contact.schema";
import { ContactStructure } from "@/types/contact.type";

export const createContact = ({
  id,
  prenom,
  nom,
  telephone,
  email,
  role,
}: CreateContactArgs): ContactApiType => {
  return {
    id: id ?? 1,
    prenom: prenom ?? "John",
    nom: nom ?? "Doe",
    telephone: telephone ?? "0123456789",
    email: email ?? "john.doe@example.com",
    role: role ?? "Directeur",
  };
};

export const createContactStructure = (
  overrides: Partial<ContactStructure> = {}
): ContactStructure => ({
  id: 1,
  codeBhasile: "C-75-01",
  departementAdministratif: "75",
  operateur: { id: 7, name: "Coallia" },
  ...overrides,
});

type CreateContactArgs = {
  id?: number;
  prenom?: string;
  nom?: string;
  telephone?: string;
  email?: string;
  role?: string;
};
