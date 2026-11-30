import { subject } from "@casl/ability";
import { useAbility } from "@casl/react";
import Button from "@codegouvfr/react-dsfr/Button";
import { PropsWithChildren, ReactElement } from "react";

import { useButtonsPanel } from "@/app/hooks/useButtonsPanel";
import { CpomApiRead } from "@/schemas/api/cpom.schema";
import { OperateurApiRead } from "@/schemas/api/operateur.schema";
import { StructureApiRead } from "@/schemas/api/structure.schema";

export const Block = ({
  title,
  iconClass,
  titleAside,
  disclaimer,
  downloadDropdown,
  onEdit,
  multipleEdit,
  children,
  entity,
  entityType,
  canEdit,
}: Props): ReactElement => {
  const { isPanelOpen, setIsPanelOpen, panelRef } = useButtonsPanel();
  const ability = useAbility();
  const isEditable =
    canEdit ?? ability.can("update", subject(entityType, entity));
  const visibleEdits = multipleEdit?.filter((edit) => edit.isVisible ?? true);

  return (
    <div className="bg-white pt-6 px-6 pb-8 border border-default-grey rounded-[10px] border-solid overflow-hidden">
      <div className="flex justify-between items-start mb-12">
        <div className="flex items-center gap-4">
          <div className="flex">
            <span className={`text-title-blue-france mr-3 ${iconClass}`} />
            <h3 className="text-title-blue-france fr-h6 mb-0">{title}</h3>
          </div>
          {titleAside}
        </div>
        <div className="flex items-center gap-2">
          {disclaimer}
          {downloadDropdown && (
            <div className="print:hidden">{downloadDropdown}</div>
          )}
          {isEditable && onEdit && (
            <Button
              priority="tertiary"
              iconId="fr-icon-edit-line"
              onClick={onEdit}
              className="print:hidden"
            >
              Modifier
            </Button>
          )}
          {isEditable && visibleEdits && visibleEdits.length > 0 && (
            <div className="relative" ref={panelRef}>
              <Button
                priority="tertiary"
                iconId="fr-icon-edit-line"
                onClick={() => setIsPanelOpen(!isPanelOpen)}
                className="print:hidden"
              >
                Modifier
              </Button>
              {isPanelOpen && (
                <div className="absolute top-full right-0 flex flex-col items-end bg-white shadow-md z-50">
                  {visibleEdits.map((edit, index) => (
                    <Button
                      key={index}
                      priority="tertiary no outline"
                      onClick={edit.onClick}
                      className="whitespace-nowrap"
                    >
                      {edit.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {children}
    </div>
  );
};

type Props = PropsWithChildren<{
  title: string;
  iconClass: string;
  titleAside?: ReactElement;
  disclaimer?: ReactElement;
  downloadDropdown?: ReactElement;
  onEdit?: () => void;
  multipleEdit?: {
    label: ReactElement;
    onClick: () => void;
    isVisible?: boolean;
  }[];
  entity: StructureApiRead | CpomApiRead | OperateurApiRead;
  entityType: "Structure" | "Cpom" | "Operateur";
  canEdit?: boolean;
}>;
