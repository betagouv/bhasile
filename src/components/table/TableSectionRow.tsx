export const TableSectionRow = ({ label, columnsCount }: Props) => (
  <tr>
    <td
      className="h-8 text-left! text-xs! font-bold uppercase bg-default-grey-hover!"
      colSpan={columnsCount}
    >
      <span className="sticky left-4 inline-block">{label}</span>
    </td>
  </tr>
);

type Props = {
  label: string;
  columnsCount: number;
};
