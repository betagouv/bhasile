export type ContactStructure = {
  id: number;
  codeBhasile: string;
  departementAdministratif: string;
  operateur: { id: number; name: string } | null;
};
