import { createPerimeterApiRead } from "tests/test-utils/factories/agent.factory";
import { describe, expect, it } from "vitest";

import { toPerimeterApiCreate } from "@/schemas/forms/base/perimeter.schema";
import {
  buildCreatedPerimeter,
  findPerimetersInZone,
  formatPerimeterAttachment,
  getDefaultPerimeterName,
} from "@/utils/perimeter.util";

const finistere = {
  scope: "DEPARTEMENT" as const,
  id: "29",
  name: "Finistère",
};

describe("perimeter.util", () => {
  it("nomme un périmètre d'après sa zone", () => {
    expect(getDefaultPerimeterName(finistere)).toBe("DDETS Finistère");
    expect(
      getDefaultPerimeterName({ scope: "REGION", id: "5", name: "Bretagne" })
    ).toBe("DREETS Bretagne");
  });

  it("retrouve les périmètres qui couvrent déjà une zone", () => {
    const sameZone = createPerimeterApiRead();
    const otherZone = createPerimeterApiRead({
      id: 4,
      zoneKey: "DEPARTEMENT:56",
    });

    expect(findPerimetersInZone([sameZone, otherZone], finistere)).toEqual([
      sameZone,
    ]);
  });

  it("convertit une région saisie dans le formulaire en identifiant numérique", () => {
    expect(
      toPerimeterApiCreate({ scope: "REGION", zoneId: "5", name: "DREETS" })
    ).toEqual({ scope: "REGION", regionId: 5, name: "DREETS" });
  });

  it("décrit le rattachement par l'échelle, ou « Sans zone » à défaut", () => {
    expect(formatPerimeterAttachment(createPerimeterApiRead())).toBe(
      "Département – DDETS Finistère"
    );
    expect(
      formatPerimeterAttachment(
        createPerimeterApiRead({ scope: null, name: "Incomplet" })
      )
    ).toBe("Sans zone – Incomplet");
  });

  it("décrit un périmètre tout juste créé à partir du formulaire et des zones", () => {
    expect(
      buildCreatedPerimeter(
        7,
        { scope: "DEPARTEMENT", zoneId: "29", name: "DDETS Finistère" },
        [finistere]
      )
    ).toEqual({
      id: 7,
      name: "DDETS Finistère",
      scope: "DEPARTEMENT",
      zoneKey: "DEPARTEMENT:29",
      zoneLabel: "29 – Finistère",
      zoneName: "Finistère",
    });
  });
});
