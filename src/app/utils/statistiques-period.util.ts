import dayjs from "dayjs";

import { TimePeriod } from "@/app/components/common/TimePeriodSelector";
import { getCurrentYear } from "@/app/utils/now.util";
import { START_YEAR, STATS_ACCOUNTED_CLOSED_MAX_YEAR } from "@/constants";
import { CompletudeStat } from "@/schemas/api/statistique.schema";

import { formatDate, getYearFromDate } from "./date.util";

export const PERIOD_WINDOW_SIZES: Record<TimePeriod, number> = {
  byMonth: 6,
  byTrimester: 4,
  byYear: 5,
};

const isDisplayedYear = (year: number, fromYear: number): boolean =>
  year >= fromYear && year <= getCurrentYear();

export const filterDisplayedPeriods = <T extends { date: string | Date }>(
  periods: T[],
  fromYear: number = START_YEAR
): T[] =>
  periods.filter((period) =>
    isDisplayedYear(getYearFromDate(period.date), fromYear)
  );

export const filterDisplayedYears = <T extends { year: number }>(
  items: T[],
  fromYear: number = START_YEAR
): T[] => items.filter((item) => isDisplayedYear(item.year, fromYear));

const filterPeriodsByRange = <T extends { date: string | Date }>(
  periods: T[],
  startMonth?: string,
  endMonth?: string,
  timePeriod?: TimePeriod
): T[] => {
  return periods.filter((periodStat) => {
    const date = dayjs(periodStat.date);
    const currentMonth = date.format("YYYY-MM");

    if (timePeriod === "byYear") {
      const currentYear = date.year();
      const startYear = startMonth
        ? Number(startMonth.split("-")[0])
        : undefined;
      const endYear = endMonth ? Number(endMonth.split("-")[0]) : undefined;

      if (startYear !== undefined && currentYear < startYear) {
        return false;
      }
      if (endYear !== undefined && currentYear > endYear) {
        return false;
      }
      return true;
    }

    if (startMonth && currentMonth < startMonth) {
      return false;
    }
    if (endMonth && currentMonth > endMonth) {
      return false;
    }
    return true;
  });
};

export const getDisplayedPeriods = <T extends { date: string | Date }>(
  periods: T[],
  fromYear: number = START_YEAR,
  startMonth?: string,
  endMonth?: string,
  timePeriod?: TimePeriod
): T[] => {
  const displayedPeriods = filterDisplayedPeriods(periods, fromYear);
  const filteredPeriods = filterPeriodsByRange(
    displayedPeriods,
    startMonth,
    endMonth,
    timePeriod
  );

  return filteredPeriods.sort(
    (firstPeriod, secondPeriod) =>
      new Date(firstPeriod.date).getTime() -
      new Date(secondPeriod.date).getTime()
  );
};

export const getYearRangeMonths = (
  startYear?: number,
  endYear?: number
): { startMonth?: string; endMonth?: string } =>
  startYear && endYear
    ? { startMonth: `${startYear}-01`, endMonth: `${endYear}-01` }
    : {};

export const formatPeriodLabel = (
  date: string | Date,
  timePeriod: TimePeriod
): string => {
  const periodDate = new Date(date);

  if (timePeriod === "byMonth") {
    const month = formatDate(periodDate, { month: "short" });
    return `${month.toLocaleUpperCase()}\n${periodDate.getFullYear()}`;
  }

  if (timePeriod === "byTrimester") {
    const quarter = Math.floor(periodDate.getMonth() / 3) + 1;
    return `T${quarter}\n${periodDate.getFullYear()}`;
  }

  return periodDate.getFullYear().toString();
};

export const isYearIncomplete = (
  completude?: CompletudeStat | null
): boolean => {
  if (!completude) {
    return false;
  }

  return !completude.isComplete;
};

export const shouldShowYearAsterisk = (year: number | string): boolean => {
  const yearNumber = typeof year === "string" ? parseInt(year, 10) : year;
  return yearNumber <= STATS_ACCOUNTED_CLOSED_MAX_YEAR;
};
