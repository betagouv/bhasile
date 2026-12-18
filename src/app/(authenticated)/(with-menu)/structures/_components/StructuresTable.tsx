"use client";

import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { useRouter } from "next/navigation";
import { ReactElement, useState } from "react";

import { Pagination } from "@/app/components/common/Pagination";
import { ListTableHeadings } from "@/app/components/lists/ListTableHeadings";
import {
  NoPermissionsModal,
  openNoPermissionsModal,
} from "@/components/NoPermissionsModal";
import { useCanUpdateStructures } from "@/hooks/useCanUpdateStructures";
import { isAgent } from "@/lib/casl/rules";
import { SessionUser } from "@/types/global";
import { StructureListItem } from "@/types/structure-list.type";
import { getStructureHref } from "@/utils/structure-link.util";

import { StructureItem } from "./StructureItem";
import {
  ACTIVE_TRAILING_COLUMNS,
  CLOSED_TRAILING_COLUMNS,
  SHARED_COLUMNS,
} from "./structuresColumns";

const finalisationModal = createModal({
  id: "finalisation-modal",
  isOpenedByDefault: false,
});

export const StructuresTable = ({
  structures,
  totalStructures,
  ariaLabelledBy,
  isClosed,
  user,
}: Props): ReactElement => {
  const router = useRouter();
  const canUpdateStructure = useCanUpdateStructures();
  const showOperateurColumn = isAgent(user);

  const visibleSharedColumns = showOperateurColumn
    ? SHARED_COLUMNS
    : SHARED_COLUMNS.filter((column) => column.column !== "operateur");

  const columns = [
    ...visibleSharedColumns,
    ...(isClosed ? CLOSED_TRAILING_COLUMNS : ACTIVE_TRAILING_COLUMNS),
  ];

  const [selectedStructure, setSelectedStructure] =
    useState<StructureListItem | null>(null);
  const handleOpenModal = (structure: StructureListItem) => {
    setSelectedStructure(structure);
    if (canUpdateStructure(structure)) {
      finalisationModal.open();
    } else {
      openNoPermissionsModal();
    }
  };

  return (
    <>
      <div className="px-4 h-full">
        <ListTableHeadings ariaLabelledBy={ariaLabelledBy} columns={columns}>
          {structures.map((structure, index) => (
            <StructureItem
              key={structure.id}
              structure={structure}
              index={index}
              handleOpenModal={handleOpenModal}
              isClosed={isClosed}
              showOperateurColumn={showOperateurColumn}
            />
          ))}
        </ListTableHeadings>
        <div className="pt-4 flex justify-center items-center">
          <Pagination totalElements={totalStructures} />
        </div>
      </div>
      <finalisationModal.Component
        title="Veuillez finaliser la création de cette structure."
        buttons={[
          {
            doClosesModal: true,
            children: "Annuler",
            type: "button",
          },
          {
            doClosesModal: false,
            children: "Je finalise la création",
            type: "button",
            onClick: () =>
              selectedStructure &&
              router.push(getStructureHref(selectedStructure)),
          },
        ]}
      >
        <p>
          La création de cette structure n’est pas terminée : son opérateur a
          transmis les données demandées mais celles-ci doivent être vérifiées
          et complétées par un agent ou une agente.
        </p>
      </finalisationModal.Component>
      <NoPermissionsModal />
    </>
  );
};

type Props = {
  structures: StructureListItem[];
  totalStructures: number;
  ariaLabelledBy: string;
  isClosed: boolean;
  user?: SessionUser;
};
