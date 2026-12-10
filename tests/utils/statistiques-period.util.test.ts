import { describe, expect, it } from "vitest";

import { getCurrentYear } from "@/app/utils/now.util";
import {
  filterDisplayedPeriods,
  filterDisplayedYears,
  formatPeriodLabel,
  getDisplayedPeriods,
  getYearRangeMonths,
  isYearIncomplete,
  shouldShowYearAsterisk,
} from "@/app/utils/statistiques-period.util";
import { START_YEAR } from "@/constants";
import { CompletudeStat } from "@/schemas/api/statistique.schema";

const periodOfYear = (year: number) => ({
  date: `${year}-06-15T00:00:00.000Z`,
});

describe("statistiques period util", () => {
  describe("filterDisplayedPeriods", () => {
    it("garde les périodes comprises entre START_YEAR et l'année courante", () => {
      const periods = [
        periodOfYear(START_YEAR),
        periodOfYear(getCurrentYear()),
      ];

      expect(filterDisplayedPeriods(periods)).toEqual(periods);
    });

    it("exclut les périodes antérieures à START_YEAR", () => {
      expect(filterDisplayedPeriods([periodOfYear(START_YEAR - 1)])).toEqual(
        []
      );
    });

    it("exclut les périodes postérieures à l'année courante", () => {
      expect(
        filterDisplayedPeriods([periodOfYear(getCurrentYear() + 10)])
      ).toEqual([]);
    });
  });

  describe("filterDisplayedYears", () => {
    it("ne garde que les millésimes affichables", () => {
      const items = [
        { year: START_YEAR - 5 },
        { year: START_YEAR },
        { year: getCurrentYear() },
        { year: 2205 },
      ];

      expect(filterDisplayedYears(items)).toEqual([
        { year: START_YEAR },
        { year: getCurrentYear() },
      ]);
    });
  });

  describe("getDisplayedPeriods", () => {
    it("trie les périodes de la plus ancienne à la plus récente", () => {
      const periods = [
        { date: `${getCurrentYear()}-03-01T00:00:00.000Z` },
        { date: `${getCurrentYear()}-01-01T00:00:00.000Z` },
        { date: `${getCurrentYear()}-02-01T00:00:00.000Z` },
      ];

      expect(getDisplayedPeriods(periods).map(({ date }) => date)).toEqual([
        `${getCurrentYear()}-01-01T00:00:00.000Z`,
        `${getCurrentYear()}-02-01T00:00:00.000Z`,
        `${getCurrentYear()}-03-01T00:00:00.000Z`,
      ]);
    });
  });

  describe("getYearRangeMonths", () => {
    it("renvoie le premier mois de chaque année bornante", () => {
      expect(getYearRangeMonths(2022, 2024)).toEqual({
        startMonth: "2022-01",
        endMonth: "2024-01",
      });
    });

    it("ne borne rien quand une des deux années manque", () => {
      expect(getYearRangeMonths(2022, undefined)).toEqual({});
      expect(getYearRangeMonths()).toEqual({});
    });
  });

  describe("formatPeriodLabel", () => {
    const date = "2025-08-15T00:00:00.000Z";

    it("formate un mois en abrégé et en majuscules, l'année à la ligne", () => {
      expect(formatPeriodLabel(date, "byMonth")).toBe("AOÛT\n2025");
    });

    it("formate un trimestre avec son numéro, l'année à la ligne", () => {
      expect(formatPeriodLabel(date, "byTrimester")).toBe("T3\n2025");
    });

    it("formate une année", () => {
      expect(formatPeriodLabel(date, "byYear")).toBe("2025");
    });
  });

  describe("isYearIncomplete", () => {
    it("renvoie false si completude est undefined", () => {
      expect(isYearIncomplete(undefined)).toBe(false);
    });

    it("renvoie false si completude est null", () => {
      expect(isYearIncomplete(null)).toBe(false);
    });

    it("renvoie false si completude.isComplete est true", () => {
      const completude: CompletudeStat = {
        isComplete: true,
        nbAttendues: 12,
        nbRenseignees: 12,
      };

      expect(isYearIncomplete(completude)).toBe(false);
    });

    it("renvoie true si completude.isComplete est false", () => {
      const completude: CompletudeStat = {
        isComplete: false,
        nbAttendues: 12,
        nbRenseignees: 8,
      };

      expect(isYearIncomplete(completude)).toBe(true);
    });

    it("gère un objet complet avec toutes les propriétés", () => {
      const completude: CompletudeStat = {
        isComplete: false,
        nbAttendues: 24,
        nbRenseignees: 12,
      };

      expect(isYearIncomplete(completude)).toBe(true);
    });
  });

  describe("shouldShowYearAsterisk", () => {
    it("renvoie true pour 2024", () => {
      expect(shouldShowYearAsterisk(2024)).toBe(true);
    });

    it("renvoie true pour les années avant 2024", () => {
      expect(shouldShowYearAsterisk(2020)).toBe(true);
      expect(shouldShowYearAsterisk(2015)).toBe(true);
    });

    it("renvoie true pour 2024 sous forme de chaîne", () => {
      expect(shouldShowYearAsterisk("2024")).toBe(true);
    });

    it("renvoie false pour 2025", () => {
      expect(shouldShowYearAsterisk(2025)).toBe(false);
    });

    it("renvoie false pour 2025 sous forme de chaîne", () => {
      expect(shouldShowYearAsterisk("2025")).toBe(false);
    });
  });
});
