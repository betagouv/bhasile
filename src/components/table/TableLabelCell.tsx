import { ReactNode } from "react";

export const TableLabelCell = ({ label, subLabel }: Props) => (
  <td className="text-left! w-55">
    <strong className="whitespace-nowrap">{label}</strong>
    {subLabel && <span className="block text-xs">{subLabel}</span>}
  </td>
);

type Props = {
  label: ReactNode;
  subLabel?: ReactNode;
};
