import { describe, expect, it } from "vitest";

import {
  computeCalloutLayout,
  computeSlices,
  extractSeriesValue,
  getAnchorRadius,
  getCalloutAngle,
  getCalloutElbow,
  getCalloutSide,
  getSeriesColors,
  polarToCartesian,
  sortIndexesByValue,
  stackLabelTops,
} from "@/utils/pie-chart.util";

describe("pie-chart.util", () => {
  describe("extractSeriesValue", () => {
    it("retourne la valeur d'une série numérique ou objet", () => {
      expect(extractSeriesValue(12)).toBe(12);
      expect(extractSeriesValue({ value: 7 })).toBe(7);
    });

    it("retourne 0 pour une série absente ou sans valeur numérique", () => {
      expect(extractSeriesValue(undefined)).toBe(0);
      expect(extractSeriesValue(null)).toBe(0);
    });
  });

  describe("getSeriesColors", () => {
    const colors = ["red", "green", "blue"];

    it("donne la troisième couleur à la deuxième série quand il y a deux séries", () => {
      expect(getSeriesColors(colors, 2)).toEqual(["red", "blue"]);
    });

    it("donne à chaque série la couleur de même rang au-delà de deux séries", () => {
      expect(getSeriesColors(colors, 3)).toEqual(["red", "green", "blue"]);
    });

    it("retombe sur la couleur de même rang quand la palette n'a que deux couleurs", () => {
      expect(getSeriesColors(["red", "green"], 2)).toEqual(["red", "green"]);
    });

    it("laisse sans couleur les séries au-delà de la palette", () => {
      expect(getSeriesColors(colors, 4)).toEqual([
        "red",
        "green",
        "blue",
        undefined,
      ]);
    });
  });

  describe("computeSlices", () => {
    it("répartit les valeurs sur le cercle dans le sens horaire depuis midi", () => {
      expect(computeSlices([25, 25, 50])).toEqual([
        { value: 25, startAngle: 0, endAngle: 90 },
        { value: 25, startAngle: 90, endAngle: 180 },
        { value: 50, startAngle: 180, endAngle: 360 },
      ]);
    });

    it("produit des segments vides quand le total est nul", () => {
      expect(computeSlices([0, 0])).toEqual([
        { value: 0, startAngle: 0, endAngle: 0 },
        { value: 0, startAngle: 0, endAngle: 0 },
      ]);
    });
  });

  describe("getCalloutAngle", () => {
    it("vise le milieu d'un segment entièrement dans la moitié droite", () => {
      expect(getCalloutAngle({ value: 1, startAngle: 0, endAngle: 90 })).toBe(
        45
      );
    });

    it("vise le milieu de la partie droite d'un segment à cheval", () => {
      expect(getCalloutAngle({ value: 1, startAngle: 90, endAngle: 270 })).toBe(
        135
      );
    });

    it("vise le bord bas d'un segment à gauche plus proche de 6 h que de midi", () => {
      expect(
        getCalloutAngle({ value: 1, startAngle: 200, endAngle: 250 })
      ).toBe(205);
    });

    it("vise le bord haut d'un segment à gauche plus proche de midi que de 6 h", () => {
      expect(
        getCalloutAngle({ value: 1, startAngle: 300, endAngle: 350 })
      ).toBe(345);
    });

    it("reste à l'intérieur d'un segment à gauche plus fin que la marge", () => {
      expect(
        getCalloutAngle({ value: 1, startAngle: 200, endAngle: 204 })
      ).toBe(202);
    });
  });

  describe("getCalloutSide", () => {
    it("place à droite un segment dont le milieu est dans la moitié droite", () => {
      expect(getCalloutSide({ value: 1, startAngle: 0, endAngle: 90 })).toBe(
        "right"
      );
    });

    it("place à gauche un segment dont le milieu est dans la moitié gauche", () => {
      expect(getCalloutSide({ value: 1, startAngle: 120, endAngle: 300 })).toBe(
        "left"
      );
    });

    it("place à droite un segment dont le milieu est exactement à 6 h", () => {
      expect(getCalloutSide({ value: 1, startAngle: 0, endAngle: 360 })).toBe(
        "right"
      );
    });
  });

  describe("polarToCartesian", () => {
    it("place l'angle 0 en haut et l'angle 90 à droite", () => {
      const top = polarToCartesian({ x: 0, y: 0 }, 10, 0);
      const right = polarToCartesian({ x: 0, y: 0 }, 10, 90);

      expect(top.x).toBeCloseTo(0);
      expect(top.y).toBeCloseTo(-10);
      expect(right.x).toBeCloseTo(10);
      expect(right.y).toBeCloseTo(0);
    });
  });

  describe("getAnchorRadius", () => {
    it("vise le milieu de l'anneau d'un donut", () => {
      expect(getAnchorRadius(180, 30)).toBe(70);
    });

    it("vise la moitié du rayon d'un camembert plein", () => {
      expect(getAnchorRadius(60)).toBe(12.5);
    });
  });

  describe("stackLabelTops", () => {
    it("décale vers le bas un label qui chevauche le précédent", () => {
      expect(
        stackLabelTops({
          desiredTops: [10, 20, 100],
          heights: [24, 24, 24],
          gap: 8,
          maxBottom: 200,
        })
      ).toEqual([10, 42, 100]);
    });

    it("empêche le premier label de remonter au-dessus du graphique", () => {
      expect(
        stackLabelTops({
          desiredTops: [-5],
          heights: [24],
          gap: 8,
          maxBottom: 100,
        })
      ).toEqual([0]);
    });

    it("remonte les labels qui dépasseraient le bas du graphique", () => {
      expect(
        stackLabelTops({
          desiredTops: [90, 100],
          heights: [24, 24],
          gap: 8,
          maxBottom: 120,
        })
      ).toEqual([64, 96]);
    });

    it("laisse déborder vers le bas des labels trop hauts pour le graphique", () => {
      expect(
        stackLabelTops({
          desiredTops: [0, 0],
          heights: [80, 80],
          gap: 8,
          maxBottom: 100,
        })
      ).toEqual([0, 88]);
    });
  });

  describe("getCalloutElbow", () => {
    const center = { x: 50, y: 50 };

    it("garde le point de sortie quand le label est à sa hauteur", () => {
      expect(
        getCalloutElbow({
          exit: { x: 80, y: 10 },
          lineY: 10,
          labelX: 200,
          center,
          clearanceRadius: 40,
        })
      ).toEqual({ x: 80, y: 10 });
    });

    it("place le coude juste à l'extérieur du cercle à la hauteur du label", () => {
      const elbow = getCalloutElbow({
        exit: { x: 80, y: 10 },
        lineY: 50,
        labelX: 200,
        center,
        clearanceRadius: 40,
      });

      expect(elbow).toEqual({ x: 90, y: 50 });
    });

    it("garde un segment horizontal minimal avant le label", () => {
      expect(
        getCalloutElbow({
          exit: { x: 80, y: 10 },
          lineY: 50,
          labelX: 95,
          center,
          clearanceRadius: 40,
        })
      ).toEqual({ x: 87, y: 50 });
    });
  });

  describe("getCalloutElbow à gauche", () => {
    const center = { x: 50, y: 50 };

    it("place le coude juste à l'extérieur du cercle, côté gauche", () => {
      expect(
        getCalloutElbow({
          exit: { x: 20, y: 10 },
          lineY: 50,
          labelX: -100,
          center,
          clearanceRadius: 40,
          side: "left",
        })
      ).toEqual({ x: 10, y: 50 });
    });

    it("garde un segment horizontal minimal avant un label à gauche", () => {
      expect(
        getCalloutElbow({
          exit: { x: 20, y: 10 },
          lineY: 50,
          labelX: 5,
          center,
          clearanceRadius: 40,
          side: "left",
        })
      ).toEqual({ x: 13, y: 50 });
    });
  });

  describe("sortIndexesByValue", () => {
    it("retourne les index triés par valeur croissante", () => {
      expect(sortIndexesByValue([30, -1, 10])).toEqual([1, 2, 0]);
    });
  });

  describe("computeCalloutLayout", () => {
    const layout = computeCalloutLayout({
      values: [31, 24, 45],
      size: 180,
      donutWidth: 30,
      labelHeights: [48, 72, 48],
      labelX: 204,
      labelGap: 8,
      firstLineCenter: 12,
    });
    const [indisponibles, caes, disponibles] = layout.items;

    it("ordonne les labels selon la hauteur de leur point", () => {
      expect(disponibles.top).toBeLessThan(indisponibles.top);
      expect(indisponibles.top).toBeLessThan(caes.top);
    });

    it("place le coude hors du donut, à la hauteur du label", () => {
      const line = indisponibles.line;
      const center = { x: 90, y: 90 };
      const distanceFromCenter = (point: { x: number; y: number }) =>
        Math.hypot(point.x - center.x, point.y - center.y);

      expect(distanceFromCenter(line!.anchor)).toBeCloseTo(70, 1);
      expect(distanceFromCenter(line!.elbow)).toBeGreaterThanOrEqual(88 - 0.01);
      expect(line!.elbow.y).toBe(line!.end.y);
    });

    it("garde les labels dans la hauteur du donut quand ils y tiennent", () => {
      const labelHeights = [40, 48, 40];
      const fittingLayout = computeCalloutLayout({
        values: [31, 24, 45],
        size: 180,
        donutWidth: 30,
        labelHeights,
        labelX: 204,
        labelGap: 8,
        firstLineCenter: 12,
      });

      fittingLayout.items.forEach(({ top }, index) => {
        expect(top).toBeGreaterThanOrEqual(0);
        expect(top + labelHeights[index]).toBeLessThanOrEqual(180);
      });
      expect(fittingLayout.height).toBe(180);
    });

    it("arrondit les coordonnées au centième pour un rendu identique serveur et client", () => {
      const coordinates = layout.items.flatMap(({ top, line }) => [
        top,
        ...(line
          ? [line.anchor, line.elbow, line.end].flatMap(({ x, y }) => [x, y])
          : []),
      ]);

      coordinates.forEach((coordinate) => {
        expect(Math.round(coordinate * 100) / 100).toBe(coordinate);
      });
    });

    it("n'attribue pas de trait à une série nulle et la place à son départ", () => {
      const zeroLayout = computeCalloutLayout({
        values: [0, 50, 50],
        size: 100,
        donutWidth: 20,
        labelHeights: [24, 24, 24],
        labelX: 124,
        labelGap: 8,
        firstLineCenter: 12,
      });

      expect(zeroLayout.items[0].line).toBeNull();
      expect(zeroLayout.items[0].top).toBe(0);
    });

    it("englobe le graphique et tous les labels dans la hauteur", () => {
      const tallLayout = computeCalloutLayout({
        values: [50, 50],
        size: 100,
        donutWidth: 20,
        labelHeights: [24, 200],
        labelX: 124,
        labelGap: 8,
        firstLineCenter: 12,
      });

      expect(tallLayout.height).toBeGreaterThan(100);
    });
  });

  describe("computeCalloutLayout de part et d'autre", () => {
    const layout = computeCalloutLayout({
      values: [25, 25, 25, 25],
      size: 100,
      labelHeights: [40, 40, 40, 40],
      labelX: 124,
      labelGap: 8,
      firstLineCenter: 12,
      placement: "sides",
    });

    it("répartit les labels selon le milieu de leur segment", () => {
      expect(layout.items.map(({ side }) => side)).toEqual([
        "right",
        "right",
        "left",
        "left",
      ]);
    });

    it("vise le milieu du segment avec le point d'ancrage", () => {
      const [, , bottomLeft] = layout.items;
      const center = { x: 50, y: 50 };

      expect(bottomLeft.line!.anchor.x).toBeLessThan(center.x);
      expect(bottomLeft.line!.anchor.y).toBeGreaterThan(center.y);
    });

    it("termine le trait d'un label à gauche en miroir du côté droit", () => {
      const [topRight, , , topLeft] = layout.items;

      expect(topRight.line!.end.x).toBe(124);
      expect(topLeft.line!.end.x).toBe(-24);
      expect(topLeft.line!.elbow.x).toBeLessThan(topLeft.line!.anchor.x);
    });

    it("empile les labels de chaque côté indépendamment", () => {
      const [topRight, , , topLeft] = layout.items;

      expect(topLeft.top).toBe(topRight.top);
    });

    it("garde tous les labels à droite par défaut", () => {
      const rightLayout = computeCalloutLayout({
        values: [25, 25, 25, 25],
        size: 100,
        labelHeights: [40, 40, 40, 40],
        labelX: 124,
        labelGap: 8,
        firstLineCenter: 12,
      });

      expect(rightLayout.items.every(({ side }) => side === "right")).toBe(
        true
      );
    });
  });
});
