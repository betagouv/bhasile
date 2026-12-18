import { alphaNumerate, type PieChartData } from "chartist";

export const PIE_CHART_PADDING = 5;

const RIGHT_HALF_END_ANGLE = 180;
const FULL_CIRCLE_ANGLE = 360;
const EDGE_ANCHOR_INSET_ANGLE = 5;
const MINIMUM_HORIZONTAL_SEGMENT = 8;
const CALLOUT_EXIT_MARGIN = 6;
const ELBOW_CLEARANCE_MARGIN = 3;
const COORDINATE_PRECISION = 100;
const CALLOUT_SIDES: CalloutSide[] = ["right", "left"];

export const extractSeriesValue = (
  seriesItem: PieChartData["series"][number] | undefined
): number => {
  if (typeof seriesItem === "number") {
    return seriesItem;
  }
  if (
    typeof seriesItem === "object" &&
    seriesItem !== null &&
    "value" in seriesItem &&
    typeof seriesItem.value === "number"
  ) {
    return seriesItem.value;
  }
  return 0;
};

export const buildSliceColorsCss = ({
  chartClass,
  isDonut,
  colors,
  seriesCount,
}: SliceColorsArgs): string => {
  const sliceClass = isDonut ? "ct-slice-donut" : "ct-slice-pie";
  const colorProperty = isDonut ? "stroke" : "fill";

  return getSeriesColors(colors, seriesCount)
    .map((color, seriesIndex) =>
      color === undefined
        ? null
        : `.${chartClass} .ct-series-${alphaNumerate(seriesIndex)} .${sliceClass} { ${colorProperty}: ${color} !important; }`
    )
    .filter((rule) => rule !== null)
    .join("\n");
};

export const getSeriesColors = (
  colors: string[],
  seriesCount: number
): (string | undefined)[] =>
  Array.from(
    { length: seriesCount },
    (_, seriesIndex) =>
      colors[getSeriesColorIndex(seriesIndex, seriesCount)] ??
      colors[seriesIndex]
  );

const getSeriesColorIndex = (
  seriesIndex: number,
  seriesCount: number
): number => (seriesCount === 2 && seriesIndex === 1 ? 2 : seriesIndex);

export const computeSlices = (values: number[]): PieSlice[] => {
  const total = values.reduce((sum, value) => sum + value, 0);

  return values.reduce<PieSlice[]>((slices, value) => {
    const startAngle = slices.at(-1)?.endAngle ?? 0;
    const sweepAngle = total > 0 ? (value / total) * FULL_CIRCLE_ANGLE : 0;
    return [
      ...slices,
      { value, startAngle, endAngle: startAngle + sweepAngle },
    ];
  }, []);
};

export const getCalloutAngle = ({ startAngle, endAngle }: PieSlice): number => {
  const rightHalfEndAngle = Math.min(endAngle, RIGHT_HALF_END_ANGLE);
  if (rightHalfEndAngle > startAngle) {
    return (startAngle + rightHalfEndAngle) / 2;
  }

  const edgeInset = Math.min(
    EDGE_ANCHOR_INSET_ANGLE,
    (endAngle - startAngle) / 2
  );
  const distanceToBottom = startAngle - RIGHT_HALF_END_ANGLE;
  const distanceToTop = FULL_CIRCLE_ANGLE - endAngle;
  return distanceToBottom <= distanceToTop
    ? startAngle + edgeInset
    : endAngle - edgeInset;
};

export const getSliceMidAngle = ({ startAngle, endAngle }: PieSlice): number =>
  (startAngle + endAngle) / 2;

export const getCalloutSide = (slice: PieSlice): CalloutSide =>
  getSliceMidAngle(slice) <= RIGHT_HALF_END_ANGLE ? "right" : "left";

export const polarToCartesian = (
  center: Point,
  radius: number,
  angle: number
): Point => {
  const angleInRadians = ((angle - 90) * Math.PI) / 180;
  return {
    x: center.x + radius * Math.cos(angleInRadians),
    y: center.y + radius * Math.sin(angleInRadians),
  };
};

export const getOuterRadius = (size: number): number =>
  size / 2 - PIE_CHART_PADDING;

export const getAnchorRadius = (size: number, donutWidth?: number): number => {
  const outerRadius = getOuterRadius(size);
  return donutWidth === undefined
    ? outerRadius / 2
    : outerRadius - donutWidth / 2;
};

export const stackLabelTops = ({
  desiredTops,
  heights,
  gap,
  maxBottom,
}: StackLabelTopsArgs): number[] => {
  const pushedDown = pushLabelsDown(desiredTops, heights, gap);
  const pulledUp = pullLabelsUp(pushedDown, heights, gap, maxBottom);
  return pushLabelsDown(pulledUp, heights, gap);
};

const pushLabelsDown = (
  desiredTops: number[],
  heights: number[],
  gap: number
): number[] =>
  desiredTops.reduce<number[]>((tops, desiredTop, index) => {
    if (index === 0) {
      return [Math.max(desiredTop, 0)];
    }
    const previousIndex = index - 1;
    const previousBottom = tops[previousIndex] + (heights[previousIndex] ?? 0);
    return [...tops, Math.max(desiredTop, previousBottom + gap)];
  }, []);

const pullLabelsUp = (
  tops: number[],
  heights: number[],
  gap: number,
  maxBottom: number
): number[] =>
  tops.reduceRight<number[]>((pulledTops, top, index) => {
    const nextTop = pulledTops[0];
    const ceiling = nextTop === undefined ? maxBottom : nextTop - gap;
    return [Math.min(top, ceiling - (heights[index] ?? 0)), ...pulledTops];
  }, []);

export const getCalloutElbow = ({
  exit,
  lineY,
  labelX,
  center,
  clearanceRadius,
  side = "right",
}: CalloutElbowArgs): Point => {
  const direction = side === "right" ? 1 : -1;
  const exitOffset = (exit.x - center.x) * direction;
  const clearedOffset = Math.max(
    exitOffset,
    getCircleHalfWidth(center, clearanceRadius, lineY)
  );
  const maximumOffset =
    (labelX - center.x) * direction - MINIMUM_HORIZONTAL_SEGMENT;
  return {
    x: center.x + direction * Math.min(clearedOffset, maximumOffset),
    y: lineY,
  };
};

const getCircleHalfWidth = (
  center: Point,
  radius: number,
  y: number
): number => {
  const verticalDistance = Math.abs(y - center.y);
  return verticalDistance < radius
    ? Math.sqrt(radius ** 2 - verticalDistance ** 2)
    : -Infinity;
};

export const sortIndexesByValue = (values: number[]): number[] =>
  values
    .map((value, index) => ({ value, index }))
    .sort((first, second) => first.value - second.value)
    .map(({ index }) => index);

export const computeCalloutLayout = ({
  values,
  size,
  donutWidth,
  labelHeights,
  labelX,
  labelGap,
  firstLineCenter,
  placement = "right",
}: CalloutLayoutArgs): CalloutLayout => {
  const center = { x: size / 2, y: size / 2 };
  const anchorRadius = getAnchorRadius(size, donutWidth);
  const exitRadius = getOuterRadius(size) + CALLOUT_EXIT_MARGIN;
  const isSides = placement === "sides";

  const callouts = computeSlices(values).map((slice) => {
    const hasLine = slice.value > 0;
    const angle = !hasLine
      ? slice.startAngle
      : isSides
        ? getSliceMidAngle(slice)
        : getCalloutAngle(slice);
    const side: CalloutSide = isSides ? getCalloutSide(slice) : "right";
    return {
      hasLine,
      side,
      anchor: polarToCartesian(center, anchorRadius, angle),
      exit: polarToCartesian(center, exitRadius, angle),
    };
  });

  const labelTops: number[] = [];
  CALLOUT_SIDES.forEach((side) => {
    const sideIndexes = callouts
      .map((callout, index) => ({ callout, index }))
      .filter(({ callout }) => callout.side === side)
      .map(({ index }) => index);
    const verticalOrder = sortIndexesByValue(
      sideIndexes.map((index) => callouts[index].exit.y)
    ).map((rank) => sideIndexes[rank]);
    const sortedTops = stackLabelTops({
      desiredTops: verticalOrder.map(
        (index) => callouts[index].exit.y - firstLineCenter
      ),
      heights: verticalOrder.map((index) => labelHeights[index] ?? 0),
      gap: labelGap,
      maxBottom: size,
    });
    verticalOrder.forEach((seriesIndex, rank) => {
      labelTops[seriesIndex] = sortedTops[rank];
    });
  });

  const roundPoint = ({ x, y }: Point): Point => ({
    x: roundCoordinate(x),
    y: roundCoordinate(y),
  });

  const items = callouts.map(({ hasLine, side, anchor, exit }, index) => {
    const lineY = labelTops[index] + firstLineCenter;
    const sideLabelX = side === "right" ? labelX : size - labelX;
    const elbow = getCalloutElbow({
      exit,
      lineY,
      labelX: sideLabelX,
      center,
      clearanceRadius: getOuterRadius(size) + ELBOW_CLEARANCE_MARGIN,
      side,
    });
    return {
      side,
      top: roundCoordinate(labelTops[index]),
      line: hasLine
        ? {
            anchor: roundPoint(anchor),
            elbow: roundPoint(elbow),
            end: roundPoint({ x: sideLabelX, y: lineY }),
          }
        : null,
    };
  });

  const labelsBottom = Math.max(
    0,
    ...items.map(({ top }, index) => top + (labelHeights[index] ?? 0))
  );

  return {
    items,
    height: roundCoordinate(Math.max(size, labelsBottom)),
  };
};

const roundCoordinate = (value: number): number =>
  Math.round(value * COORDINATE_PRECISION) / COORDINATE_PRECISION;

export type Point = { x: number; y: number };

export type PieSlice = { value: number; startAngle: number; endAngle: number };

export type CalloutPlacement = "right" | "sides";

export type CalloutSide = "right" | "left";

export type CalloutLine = { anchor: Point; elbow: Point; end: Point };

export type CalloutLayout = {
  items: { side: CalloutSide; top: number; line: CalloutLine | null }[];
  height: number;
};

type SliceColorsArgs = {
  chartClass: string;
  isDonut: boolean;
  colors: string[];
  seriesCount: number;
};

type StackLabelTopsArgs = {
  desiredTops: number[];
  heights: number[];
  gap: number;
  maxBottom: number;
};

type CalloutElbowArgs = {
  exit: Point;
  lineY: number;
  labelX: number;
  center: Point;
  clearanceRadius: number;
  side?: CalloutSide;
};

type CalloutLayoutArgs = {
  values: number[];
  size: number;
  donutWidth?: number;
  labelHeights: number[];
  labelX: number;
  labelGap: number;
  firstLineCenter: number;
  placement?: CalloutPlacement;
};
