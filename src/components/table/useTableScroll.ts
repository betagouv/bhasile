import { RefObject, useEffect, useLayoutEffect } from "react";

const SCROLLED_THRESHOLD_IN_PX = 10;

export const useTableScroll = (
  scrollableAreaRef: RefObject<HTMLDivElement | null>,
  tableRef: RefObject<HTMLTableElement | null>,
  { defaultScrollRight }: Options
) => {
  useLayoutEffect(() => {
    const scrollableArea = scrollableAreaRef.current;
    if (scrollableArea && defaultScrollRight) {
      scrollableArea.scrollLeft = scrollableArea.scrollWidth;
    }
  }, [scrollableAreaRef, defaultScrollRight]);

  useEffect(() => {
    const scrollableArea = scrollableAreaRef.current;
    const table = tableRef.current;
    if (!scrollableArea || !table) {
      return;
    }

    const markScrolledFromStart = () => {
      const isScrolledFromStart =
        scrollableArea.scrollLeft >= SCROLLED_THRESHOLD_IN_PX;
      table.toggleAttribute("data-scrolled", isScrolledFromStart);
    };

    markScrolledFromStart();
    scrollableArea.addEventListener("scroll", markScrolledFromStart, {
      passive: true,
    });
    return () =>
      scrollableArea.removeEventListener("scroll", markScrolledFromStart);
  }, [scrollableAreaRef, tableRef]);
};

type Options = {
  defaultScrollRight?: boolean;
};
