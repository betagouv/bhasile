"use client";

import { ReactElement, ReactNode } from "react";

import { useExportContext } from "@/contexts/ExportContext";

export const ChartWithLegendLayout = ({
  chart,
  legend,
  chartWidth = "twoThirds",
}: Props): ReactElement => {
  const isExporting = useExportContext();
  const classNames = isExporting
    ? EXPORT_CLASS_NAMES
    : SCREEN_CLASS_NAMES[chartWidth];

  return (
    <div className={classNames.container}>
      <div className={classNames.chart}>{chart}</div>
      <div className={`break-inside-avoid ${classNames.legend}`}>{legend}</div>
    </div>
  );
};

const EXPORT_CLASS_NAMES: LayoutClassNames = {
  container: "flex flex-col gap-4",
  chart: "w-full",
  legend: "",
};

const SCREEN_CLASS_NAMES: Record<ChartWidth, LayoutClassNames> = {
  twoThirds: {
    container: "grid grid-cols-3 gap-10",
    chart: "col-span-2",
    legend: "",
  },
  fill: {
    container: "flex",
    chart: "flex-4",
    legend: "pl-5",
  },
};

type ChartWidth = "twoThirds" | "fill";

type LayoutClassNames = {
  container: string;
  chart: string;
  legend: string;
};

type Props = {
  chart: ReactNode;
  legend: ReactNode;
  chartWidth?: ChartWidth;
};
