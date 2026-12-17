"use client";

import {
  CSSProperties,
  PropsWithChildren,
  ReactElement,
  ReactNode,
  useRef,
} from "react";

import { cn } from "@/app/utils/classname.util";

import {
  bodyDataCellPaddingClasses,
  borderClasses,
  containerClasses,
  dataCellClasses,
  headDataCellPaddingClasses,
  headerCellClasses,
  printClasses,
  stickyFirstCellClasses,
  stickyLayoutClasses,
  stickyRightBorderClasses,
  stickyShadowClasses,
} from "./table.classes";
import { TableHeadRow } from "./TableHeadRow";
import { useTableScroll } from "./useTableScroll";

const DEFAULT_FIRST_COLUMN_WIDTH = "15rem";

export const Table = ({
  children,
  title,
  headings,
  preHeadings,
  ariaLabelledBy,
  className,
  borderless,
  hasErrors,
  stickFirstColumn,
  firstColumnWidth = DEFAULT_FIRST_COLUMN_WIDTH,
  defaultScrollRight,
  overlay,
}: Props) => {
  const scrollableAreaRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  useTableScroll(scrollableAreaRef, tableRef, { defaultScrollRight });

  const columnSizes = {
    "--first-column-width": firstColumnWidth,
    "--value-columns": Math.max(headings.length - 1, 1),
  } as CSSProperties;

  return (
    <div
      className={cn(
        containerClasses,
        headerCellClasses,
        dataCellClasses,
        !borderless && borderClasses,
        hasErrors && "border-action-high-error",
        className
      )}
    >
      <div
        ref={scrollableAreaRef}
        className={cn(
          "relative w-full max-w-full min-w-0 overflow-x-auto rounded-[inherit]",
          stickFirstColumn && "contain-inline-size"
        )}
      >
        <table
          ref={tableRef}
          aria-labelledby={ariaLabelledBy}
          style={stickFirstColumn ? columnSizes : undefined}
          className={cn(
            stickFirstColumn
              ? [
                  stickyLayoutClasses,
                  stickyFirstCellClasses,
                  stickyShadowClasses,
                  stickyRightBorderClasses,
                ]
              : "min-w-full",
            printClasses
          )}
        >
          {stickFirstColumn && (
            <colgroup className="print:hidden">
              <col className="w-(--first-column-width)" />
            </colgroup>
          )}
          {title && <caption>{title}</caption>}
          <thead className={headDataCellPaddingClasses}>
            {preHeadings && (
              <TableHeadRow
                headings={preHeadings}
                className="bg-default-grey-hover"
              />
            )}
            <TableHeadRow
              headings={headings}
              className={cn(!preHeadings && "bg-default-grey-hover")}
            />
          </thead>
          <tbody className={bodyDataCellPaddingClasses}>{children}</tbody>
        </table>
        {overlay}
      </div>
    </div>
  );
};

type Props = PropsWithChildren<{
  title?: string;
  headings: (string | ReactElement)[];
  preHeadings?: (string | ReactElement)[];
  ariaLabelledBy: string;
  className?: string;
  borderless?: boolean;
  hasErrors?: boolean;
  stickFirstColumn?: boolean;
  firstColumnWidth?: string;
  defaultScrollRight?: boolean;
  overlay?: ReactNode;
}>;
