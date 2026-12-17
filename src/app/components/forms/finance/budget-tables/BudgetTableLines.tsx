import { Fragment, ReactNode } from "react";

import { TableSectionRow } from "@/components/table/TableSectionRow";
import { BudgetApiType } from "@/schemas/api/budget.schema";
import { CpomStructureApiWrite } from "@/schemas/api/cpom.schema";
import { StructureType } from "@/types/structure.type";

import { BudgetTableLine } from "./BudgetTableLine";

export const BudgetTableLines = ({
  type,
  lines,
  budgets,
  cpomStructures,
  years,
  enabledYears,
  canEdit = true,
}: Props) => {
  return (
    <>
      {lines.map((block) => (
        <Fragment key={block.title}>
          <TableSectionRow
            label={block.title}
            columnsCount={years.length + 1}
          />
          {block.lines.map((line) => (
            <BudgetTableLine
              key={"line-" + line.name}
              name={line.name}
              label={line.label}
              subLabel={line.subLabel}
              years={years}
              disabledYearsStart={line.disabledYearsStart}
              enabledYears={enabledYears ?? line.enabledYears}
              colored={line.colored}
              budgets={budgets}
              cpomStructures={cpomStructures}
              type={type}
              canEdit={canEdit}
            />
          ))}
        </Fragment>
      ))}
    </>
  );
};

type Props = {
  type?: StructureType;
  lines: {
    title: string;
    lines: {
      name: string;
      label: string | ReactNode;
      subLabel?: string;
      colored?: boolean;
      disabledYearsStart?: number;
      enabledYears?: number[];
    }[];
  }[];
  budgets?: BudgetApiType[];
  cpomStructures?: CpomStructureApiWrite[];
  years: number[];
  enabledYears?: number[];
  canEdit?: boolean;
};
