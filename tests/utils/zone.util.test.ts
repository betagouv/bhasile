import { describe, expect, it } from "vitest";

import { buildZoneSummary, getZoneItems } from "@/app/utils/zone.util";

describe("zone util", () => {
  describe("getZoneItems", () => {
    it("regroupe les départements d'une région complète en un seul élément", () => {
      expect(getZoneItems(["14", "27", "50", "61", "76"])).toEqual([
        {
          label: "Normandie",
          departementNumeros: ["14", "27", "50", "61", "76"],
        },
      ]);
    });

    it("place en premier la région complète avant un département qui la précède alphabétiquement", () => {
      const [firstItem] = getZoneItems(["01", "29", "22", "35", "56"]);
      expect(firstItem.label).toBe("Bretagne");
    });

    it("place en premier le département le plus tôt dans l'ordre alphabétique quand aucune région n'est complète", () => {
      const [firstItem] = getZoneItems(["50", "14"]);
      expect(firstItem).toEqual({
        label: "Calvados",
        departementNumeros: ["14"],
      });
    });

    it("renvoie un seul élément pour un seul département", () => {
      expect(getZoneItems(["14"])).toHaveLength(1);
    });

    it("renvoie une liste vide pour une zone vide", () => {
      expect(getZoneItems([])).toEqual([]);
    });
  });

  describe("buildZoneSummary", () => {
    it("affiche le nom de la région quand tous ses départements sont sélectionnés", () => {
      expect(buildZoneSummary(["14", "27", "50", "61", "76"])).toBe(
        "Normandie"
      );
    });

    it("affiche les noms des départements quand la région est partielle", () => {
      expect(buildZoneSummary(["14", "50"])).toBe("Calvados +1");
    });

    it("conserve un code inconnu pour ne pas afficher un filtre actif comme vide", () => {
      expect(buildZoneSummary(["999"])).toBe("999");
      expect(buildZoneSummary(["14", "999"])).toBe("Calvados +1");
    });

    it("place les régions complètes avant les départements isolés", () => {
      expect(buildZoneSummary(["14", "27", "50", "61", "76", "29", "35"])).toBe(
        "Normandie +2"
      );
    });

    it("trie les régions complètes par ordre alphabétique", () => {
      expect(
        buildZoneSummary(["14", "27", "50", "61", "76", "22", "29", "35", "56"])
      ).toBe("Bretagne +1");
    });

    it("renvoie undefined pour une liste vide", () => {
      expect(buildZoneSummary([])).toBeUndefined();
    });

    it("renvoie undefined pour une sélection vide", () => {
      expect(buildZoneSummary([])).toBeUndefined();
    });
  });
});
