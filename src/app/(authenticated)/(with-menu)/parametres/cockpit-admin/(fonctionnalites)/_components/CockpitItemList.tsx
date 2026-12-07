import Button from "@codegouvfr/react-dsfr/Button";
import { ReactElement, ReactNode } from "react";

export const CockpitItemList = <T extends { id: number }>({
  items,
  renderLabel,
  onEdit,
  onDelete,
}: Props<T>): ReactElement => (
  <ul className="list-none p-0 m-0 bg-white border border-default-grey rounded-[10px]">
    {items.map((item) => (
      <li
        key={item.id}
        className="flex items-center justify-between gap-4 px-6 py-3 border-b border-default-grey last:border-b-0"
      >
        <span>{renderLabel(item)}</span>
        <div className="flex shrink-0 gap-2">
          {onEdit && (
            <Button
              priority="tertiary no outline"
              size="small"
              iconId="fr-icon-edit-line"
              onClick={() => onEdit(item)}
            >
              Modifier
            </Button>
          )}
          <Button
            priority="tertiary no outline"
            size="small"
            iconId="fr-icon-delete-line"
            onClick={() => onDelete(item)}
          >
            Supprimer
          </Button>
        </div>
      </li>
    ))}
  </ul>
);

type Props<T> = {
  items: T[];
  renderLabel: (item: T) => ReactNode;
  onEdit?: (item: T) => void;
  onDelete: (item: T) => void;
};
