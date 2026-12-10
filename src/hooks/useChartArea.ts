import type { Area, Layout } from "chartist";
import { useCallback, useState } from "react";

export const useChartArea = () => {
  const [area, setArea] = useState<Area | null>(null);

  const trackArea = useCallback((layout: Layout) => {
    setArea((previousArea) =>
      isSameArea(previousArea, layout.area) ? previousArea : layout.area
    );
  }, []);

  return { area, trackArea };
};

const isSameArea = (previous: Area | null, next: Area): boolean =>
  previous !== null &&
  previous.x1 === next.x1 &&
  previous.x2 === next.x2 &&
  previous.y1 === next.y1 &&
  previous.y2 === next.y2;
