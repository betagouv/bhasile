const MAX_BAR_WIDTH = 10;
const GROUP_WIDTH_RATIO = 0.7;

export const getBarPlacement = ({
  seriesIndex,
  seriesCount,
  stepWidth,
}: BarPlacementOptions): { offset: number; width: number } => {
  const groupSlots = getSlotPosition(seriesCount - 1) + 1;
  const width = Math.min(
    MAX_BAR_WIDTH,
    (stepWidth * GROUP_WIDTH_RATIO) / groupSlots
  );
  const offset = (getSlotPosition(seriesIndex) + 0.5 - groupSlots / 2) * width;
  return { offset, width };
};

const getSlotPosition = (seriesIndex: number): number =>
  seriesIndex + Math.floor(seriesIndex / 2);

type BarPlacementOptions = {
  seriesIndex: number;
  seriesCount: number;
  stepWidth: number;
};
