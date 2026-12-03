import { describe, expect, it } from "vitest";

import { getBarPlacement } from "@/utils/bar-chart.util";

const placeAll = (seriesCount: number, stepWidth: number) =>
  Array.from({ length: seriesCount }, (_, seriesIndex) =>
    getBarPlacement({ seriesIndex, seriesCount, stepWidth })
  );

describe("bar-chart.util", () => {
  describe("getBarPlacement", () => {
    it("accole les barres d'une paire et centre la paire sur son libellé", () => {
      expect(placeAll(2, 100)).toEqual([
        { offset: -5, width: 10 },
        { offset: 5, width: 10 },
      ]);
    });

    it("sépare deux paires d'une largeur de barre, le groupe restant centré", () => {
      expect(placeAll(4, 100).map(({ offset }) => offset)).toEqual([
        -20, -10, 10, 20,
      ]);
    });

    it("plafonne la largeur des barres quand la place le permet", () => {
      expect(placeAll(4, 500).every(({ width }) => width === 10)).toBe(true);
    });

    it("rétrécit les barres pour que le groupe tienne dans son libellé quand la place manque", () => {
      const stepWidth = 40;
      const placements = placeAll(4, stepWidth);
      const groupStart = placements[0].offset - placements[0].width / 2;
      const groupEnd = placements[3].offset + placements[3].width / 2;

      expect(placements[0].width).toBeCloseTo(5.6);
      expect(groupEnd - groupStart).toBeLessThan(stepWidth);
      expect(groupStart + groupEnd).toBeCloseTo(0);
    });
  });
});
