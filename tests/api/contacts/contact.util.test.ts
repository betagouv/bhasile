import { describe, expect, it } from "vitest";

import { withContactStructures } from "@/app/api/contacts/contact.util";

const structure = {
  id: 1,
  codeBhasile: "PAR-1",
  departementAdministratif: "75",
  operateur: { id: 4, name: "Adoma" },
};

describe("contact.util", () => {
  describe("withContactStructures", () => {
    it("garde les users avec un accès propre ou contacts d'une structure, avec leurs structures", () => {
      const users = withContactStructures(
        [
          { email: "jules@adoma.fr", hasAccess: false },
          { email: "agent@dreets.gouv.fr", hasAccess: true },
          { email: "inconnu@adoma.fr", hasAccess: false },
        ],
        new Map([["jules@adoma.fr", [structure]]]),
        ({ hasAccess }) => hasAccess
      );

      expect(
        users.map(({ user, contactStructures }) => [
          user.email,
          contactStructures.map(({ codeBhasile }) => codeBhasile),
        ])
      ).toEqual([
        ["jules@adoma.fr", ["PAR-1"]],
        ["agent@dreets.gouv.fr", []],
      ]);
    });
  });
});
