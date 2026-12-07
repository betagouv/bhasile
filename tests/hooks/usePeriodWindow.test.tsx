import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { ExportContext } from "@/contexts/ExportContext";
import { usePeriodWindow } from "@/hooks/usePeriodWindow";

const PERIODS = Array.from({ length: 12 }, (_, index) => index);

describe("usePeriodWindow", () => {
  it("masque la navigation quand toutes les périodes tiennent dans la fenêtre", () => {
    const { result } = renderHook(() =>
      usePeriodWindow(PERIODS, { windowSize: 12 })
    );

    expect(result.current.visiblePeriods).toEqual(PERIODS);
    expect(result.current.navigation.isNavigable).toBe(false);
  });

  it("fait défiler la fenêtre vers les périodes précédentes puis suivantes", () => {
    const { result } = renderHook(() =>
      usePeriodWindow(PERIODS, { windowSize: 6 })
    );

    expect(result.current.visiblePeriods).toEqual([6, 7, 8, 9, 10, 11]);
    expect(result.current.navigation.canGoForward).toBe(false);

    act(() => result.current.navigation.goBack());
    expect(result.current.visiblePeriods).toEqual([3, 4, 5, 6, 7, 8]);

    act(() => result.current.navigation.goBack());
    expect(result.current.visiblePeriods).toEqual([0, 1, 2, 3, 4, 5]);
    expect(result.current.navigation.canGoBack).toBe(false);

    act(() => result.current.navigation.goForward());
    expect(result.current.visiblePeriods).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it("revient aux périodes les plus récentes quand resetKey change", () => {
    const { result, rerender } = renderHook(
      ({ resetKey }) => usePeriodWindow(PERIODS, { windowSize: 6, resetKey }),
      { initialProps: { resetKey: "byMonth" } }
    );

    act(() => result.current.navigation.goBack());
    rerender({ resetKey: "byTrimester" });

    expect(result.current.visiblePeriods).toEqual([6, 7, 8, 9, 10, 11]);
  });

  it("affiche les périodes les plus récentes sans navigation à l'export", () => {
    const { result } = renderHook(
      () => usePeriodWindow(PERIODS, { windowSize: 6 }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ExportContext.Provider value>{children}</ExportContext.Provider>
        ),
      }
    );

    expect(result.current.visiblePeriods).toEqual([6, 7, 8, 9, 10, 11]);
    expect(result.current.navigation.isNavigable).toBe(false);
  });
});
