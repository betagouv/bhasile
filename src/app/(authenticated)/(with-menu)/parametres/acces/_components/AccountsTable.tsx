"use client";

import { ReactElement } from "react";

import { Pagination } from "@/app/components/common/Pagination";
import { ListTableHeadings } from "@/app/components/lists/ListTableHeadings";
import { ListColumn } from "@/types/ListColumn";

export const AccountsTable = ({
  columns,
  totalAccounts,
  ariaLabelledBy,
  children,
}: Props): ReactElement => (
  <div className="px-4 h-full">
    <ListTableHeadings ariaLabelledBy={ariaLabelledBy} columns={columns}>
      {children}
    </ListTableHeadings>
    <div className="pt-4 flex justify-center items-center">
      <Pagination totalElements={totalAccounts} />
    </div>
  </div>
);

type Props = {
  columns: ListColumn[];
  totalAccounts: number;
  ariaLabelledBy: string;
  children: ReactElement[];
};
