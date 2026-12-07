import { describe, expect, it } from "vitest";

import { getPeriodWindow } from "@/utils/period-window.util";

describe("period-window.util", () => {
  describe("getPeriodWindow", () => {
    it("affiche les périodes les plus récentes par défaut", () => {
      expect(
        getPeriodWindow({ periodsCount: 15, windowSize: 10, periodsBack: 0 })
      ).toEqual({
        start: 5,
        end: 15,
        periodsBack: 0,
        maxPeriodsBack: 5,
        earlierPeriodsBack: 5,
        laterPeriodsBack: 0,
      });
    });

    it("recule d'une demi-fenêtre sans dépasser la période la plus ancienne", () => {
      expect(
        getPeriodWindow({ periodsCount: 20, windowSize: 6, periodsBack: 12 })
      ).toMatchObject({
        start: 2,
        end: 8,
        maxPeriodsBack: 14,
        earlierPeriodsBack: 14,
        laterPeriodsBack: 9,
      });
    });

    it("borne un recul trop grand, par exemple après un changement de période", () => {
      expect(
        getPeriodWindow({ periodsCount: 12, windowSize: 10, periodsBack: 30 })
      ).toMatchObject({ start: 0, end: 10, periodsBack: 2 });
    });

    it("affiche toutes les périodes quand elles tiennent dans la fenêtre", () => {
      expect(
        getPeriodWindow({ periodsCount: 4, windowSize: 10, periodsBack: 0 })
      ).toMatchObject({ start: 0, end: 4, maxPeriodsBack: 0 });
    });
  });
});
