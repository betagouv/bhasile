import { describe, expect, it } from "vitest";

import {
  buildDepartementNumeroByName,
  findDepartementNumero,
} from "@/utils-server/departement-name.server.util";

const numeroByName = buildDepartementNumeroByName([
  { numero: "03", name: "Allier" },
  { numero: "93", name: "Seine-Saint-Denis" },
]);

describe("findDepartementNumero", () => {
  it("retrouve un département par son nom, sans tenir compte de la casse ni des espaces", () => {
    expect(findDepartementNumero(numeroByName, "  ALLIER ")).toBe("03");
  });

  it("corrige les fautes connues avant de chercher", () => {
    expect(findDepartementNumero(numeroByName, "Seine-St-Denis")).toBe("93");
  });

  it("renvoie null pour un nom vide ou inconnu", () => {
    expect(findDepartementNumero(numeroByName, "")).toBeNull();
    expect(findDepartementNumero(numeroByName, "Atlantide")).toBeNull();
  });
});
