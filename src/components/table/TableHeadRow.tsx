import { Fragment, ReactElement } from "react";

export const TableHeadRow = ({ headings, className }: Props) => (
  <tr className={className}>
    {headings.map((heading, index) =>
      typeof heading === "string" ? (
        <th scope="col" key={`col-${index}`}>
          {heading}
        </th>
      ) : (
        <Fragment key={index}>{heading}</Fragment>
      )
    )}
  </tr>
);

type Props = {
  headings: (string | ReactElement)[];
  className?: string;
};
