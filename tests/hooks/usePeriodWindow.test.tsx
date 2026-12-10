import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import type { TimePeriod } from "@/app/components/common/TimePeriodSelector";
import { ExportContext } from "@/contexts/ExportContext";
import { usePeriodWindow } from "@/hooks/usePeriodWindow";

const PERIODS = Array.from({ length: 12 }, (_, index) => index);

describe("usePeriodWindow", () => {
  it("masque la navigation quand toutes les périodes tiennent dans la fenêtre", () => {
    const periods = PERIODS.slice(0, 5);
    const { result } = renderHook(() => usePeriodWindow(periods, "byYear"));

    expect(result.current.visiblePeriods).toEqual(periods);
    expect(result.current.navigation.isNavigable).toBe(false);
  });

  it("affiche 6 mois, 4 trimestres ou 5 années selon la granularité", () => {
    const { result, rerender } = renderHook(
      ({ timePeriod }) => usePeriodWindow(PERIODS, timePeriod),
      { initialProps: { timePeriod: "byMonth" as TimePeriod } }
    );
    expect(result.current.visiblePeriods).toEqual([6, 7, 8, 9, 10, 11]);

    rerender({ timePeriod: "byTrimester" });
    expect(result.current.visiblePeriods).toEqual([8, 9, 10, 11]);

    rerender({ timePeriod: "byYear" });
    expect(result.current.visiblePeriods).toEqual([7, 8, 9, 10, 11]);
  });

  it("fait défiler la fenêtre vers les périodes précédentes puis suivantes", () => {
    const { result } = renderHook(() => usePeriodWindow(PERIODS, "byMonth"));

    expect(result.current.navigation.canGoForward).toBe(false);

    act(() => result.current.navigation.goBack());
    expect(result.current.visiblePeriods).toEqual([3, 4, 5, 6, 7, 8]);

    act(() => result.current.navigation.goBack());
    expect(result.current.visiblePeriods).toEqual([0, 1, 2, 3, 4, 5]);
    expect(result.current.navigation.canGoBack).toBe(false);

    act(() => result.current.navigation.goForward());
    expect(result.current.visiblePeriods).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it("revient aux périodes les plus récentes quand la granularité change", () => {
    const { result, rerender } = renderHook(
      ({ timePeriod }) => usePeriodWindow(PERIODS, timePeriod),
      { initialProps: { timePeriod: "byMonth" as TimePeriod } }
    );

    act(() => result.current.navigation.goBack());
    rerender({ timePeriod: "byTrimester" });

    expect(result.current.visiblePeriods).toEqual([8, 9, 10, 11]);
  });

  it("affiche toutes les périodes sans navigation à l'export", () => {
    const { result } = renderHook(() => usePeriodWindow(PERIODS, "byMonth"), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ExportContext.Provider value>{children}</ExportContext.Provider>
      ),
    });

    expect(result.current.visiblePeriods).toEqual(PERIODS);
    expect(result.current.navigation.isNavigable).toBe(false);
  });
});
