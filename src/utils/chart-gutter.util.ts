import type { Area, Layout, SceneNode } from "chartist";

import type { PeriodNavigation } from "@/hooks/usePeriodWindow";

export const getNavigationGutter = (navigation?: PeriodNavigation): number =>
  navigation?.isNavigable ? NAVIGATION_GUTTER : 0;

export const outsetArea = (area: Area, gutter: number): Area => ({
  ...area,
  x1: area.x1 - gutter,
  x2: area.x2 + gutter,
  width: area.width + 2 * gutter,
});

export const getGutterListeners = (
  gutter: number,
  {
    onLayout,
    compose,
  }: {
    onLayout?: (layout: Layout) => void;
    compose?: (current: SceneNode) => SceneNode | undefined;
  } = {}
) => {
  let appliedGutter = 0;

  return {
    layout: (layout: Layout): Layout => {
      appliedGutter = layout.area.width > 2 * gutter ? gutter : 0;
      const insetLayout = {
        ...layout,
        area: outsetArea(layout.area, -appliedGutter),
      };
      onLayout?.(insetLayout);
      return insetLayout;
    },
    compose: (current: SceneNode): SceneNode | undefined =>
      compose?.(current) ?? extendGridIntoGutters(current, appliedGutter),
  };
};

const extendGridIntoGutters = (
  current: SceneNode,
  gutter: number
): SceneNode | undefined => {
  if (gutter === 0 || current.role !== "grid") {
    return;
  }
  if (current.ctx.axis.dimension !== "y") {
    return;
  }
  return current.attr({
    x1: current.ctx.x1 - gutter,
    x2: current.ctx.x2 + gutter,
  });
};

const NAVIGATION_GUTTER = 40;
