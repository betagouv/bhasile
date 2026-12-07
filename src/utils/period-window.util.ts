export const getPeriodWindow = ({
  periodsCount,
  windowSize,
  periodsBack,
}: PeriodWindowOptions): PeriodWindow => {
  const maxPeriodsBack = Math.max(0, periodsCount - windowSize);
  const clampedPeriodsBack = Math.min(Math.max(periodsBack, 0), maxPeriodsBack);
  const end = periodsCount - clampedPeriodsBack;
  const step = Math.max(1, Math.ceil(windowSize / 2));

  return {
    start: Math.max(0, end - windowSize),
    end,
    periodsBack: clampedPeriodsBack,
    maxPeriodsBack,
    earlierPeriodsBack: Math.min(clampedPeriodsBack + step, maxPeriodsBack),
    laterPeriodsBack: Math.max(clampedPeriodsBack - step, 0),
  };
};

type PeriodWindowOptions = {
  periodsCount: number;
  windowSize: number;
  periodsBack: number;
};

type PeriodWindow = {
  start: number;
  end: number;
  periodsBack: number;
  maxPeriodsBack: number;
  earlierPeriodsBack: number;
  laterPeriodsBack: number;
};
