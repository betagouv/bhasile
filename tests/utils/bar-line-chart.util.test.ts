import { findAll, type SceneNode, toScene } from "chartist";
import { describe, expect, it } from "vitest";

import {
  getBarLineChartConfig,
  getBarLineChartStyle,
  getHoveredLabelIndex,
  getValueBoundsWithMargin,
  getZeroBasedBoundsWithMargin,
} from "@/utils/bar-line-chart.util";

const SIZE = { width: 600, height: 340 };

const chartData = {
  labels: ["2022", "2023", "2024"],
  barsSeries: [
    [5, 0, 3],
    [0, -2, 0],
  ],
  lineSeries: [5, 3, 6],
};

const getLabelAxisIds = (scene: SceneNode) =>
  findAll(scene, { role: "label" }).map(({ ctx }) =>
    ctx.kind === "axis" && "id" in ctx.axis ? ctx.axis.id : undefined
  );

describe("bar-line-chart.util", () => {
  describe("getBarLineChartConfig", () => {
    it("aligne chaque point de la ligne sur le centre des barres de son libellé", () => {
      const scene = toScene(getBarLineChartConfig(chartData), SIZE);

      const barXs = findAll(scene, { role: "bar" })
        .filter(({ ctx }) => ctx.seriesIndex === 0)
        .map(({ ctx }) => ctx.x1);
      const pointXs = findAll(scene, { role: "point" }).map(({ ctx }) => ctx.x);

      expect(pointXs).toEqual(barXs);
    });

    it("dessine les barres et la ligne dans des séries distinctes, dans l'ordre des couleurs", () => {
      const scene = toScene(getBarLineChartConfig(chartData), SIZE);

      expect(
        findAll(scene, { role: "series" }).map(({ classes }) =>
          classes.filter((className) => className !== "ct-series")
        )
      ).toEqual([["ct-series-a"], ["ct-series-b"], ["ct-series-c"]]);
    });

    it("place la ligne sur l'axe des barres sans axe dédié", () => {
      const scene = toScene(getBarLineChartConfig(chartData), SIZE);

      expect(new Set(getLabelAxisIds(scene))).toEqual(new Set(["x", "bars"]));
    });

    it("donne à la ligne son propre axe à droite, sans grille, quand il est demandé", () => {
      const scene = toScene(
        getBarLineChartConfig({ ...chartData, lineAxis: { offset: 50 } }),
        SIZE
      );

      expect(getLabelAxisIds(scene)).toContain("line");
      expect(
        findAll(scene, { role: "grid" }).every(
          ({ ctx }) => "id" in ctx.axis && ctx.axis.id === "bars"
        )
      ).toBe(true);
    });

    it("masque les libellés de l'axe des abscisses quand ils sont rendus à part", () => {
      const scene = toScene(
        getBarLineChartConfig({ ...chartData, showXLabels: false }),
        SIZE
      );

      expect(getLabelAxisIds(scene)).not.toContain("x");
    });

    it("applique les bornes données à l'axe des barres", () => {
      const scene = toScene(
        getBarLineChartConfig({
          ...chartData,
          barsAxis: { low: -10, high: 10 },
        }),
        SIZE
      );

      const barsLabels = findAll(scene, { role: "label" })
        .filter(
          ({ ctx }) =>
            ctx.kind === "axis" && "id" in ctx.axis && ctx.axis.id === "bars"
        )
        .map(({ ctx }) => ctx.kind === "axis" && ctx.text);

      expect(barsLabels.at(0)).toBe("-10");
      expect(barsLabels.at(-1)).toBe("10");
    });
  });

  describe("getBarLineChartStyle", () => {
    it("associe les couleurs des barres puis de la ligne aux séries, et fixe les épaisseurs", () => {
      expect(
        getBarLineChartStyle({
          colors: { bars: ["green", "red"], line: "blue" },
          barWidth: 25,
          pointSize: 6,
        })
      ).toEqual({
        "--ct-bar-width": "25px",
        "--ct-line-width": "2px",
        "--ct-point-size": "6px",
        "--ct-series-a": "green",
        "--ct-series-b": "red",
        "--ct-series-c": "blue",
      });
    });
  });

  describe("getValueBoundsWithMargin", () => {
    it("ajoute 10 % de l'amplitude de part et d'autre, zéro compris", () => {
      expect(getValueBoundsWithMargin([20, -80])).toEqual({
        low: -90,
        high: 30,
      });
      expect(getValueBoundsWithMargin([50])).toEqual({ low: -5, high: 55 });
    });
  });

  describe("getZeroBasedBoundsWithMargin", () => {
    it("part de zéro et ajoute 10 % du maximum en haut, en ignorant les valeurs nulles", () => {
      expect(getZeroBasedBoundsWithMargin([3, null, 4])).toEqual({
        low: 0,
        high: 4.4,
      });
    });

    it("renvoie un axe nul quand il n'y a aucune valeur", () => {
      expect(getZeroBasedBoundsWithMargin([null])).toEqual({ low: 0, high: 0 });
    });
  });

  describe("getHoveredLabelIndex", () => {
    const area = { x1: 50, width: 300 };

    it("renvoie l'index du libellé sous le curseur dans la zone de tracé", () => {
      expect(getHoveredLabelIndex(50, area, 3)).toBe(0);
      expect(getHoveredLabelIndex(200, area, 3)).toBe(1);
      expect(getHoveredLabelIndex(350, area, 3)).toBe(2);
    });

    it("renvoie null hors de la zone de tracé ou sans libellé", () => {
      expect(getHoveredLabelIndex(49, area, 3)).toBeNull();
      expect(getHoveredLabelIndex(351, area, 3)).toBeNull();
      expect(getHoveredLabelIndex(200, area, 0)).toBeNull();
    });
  });
});
