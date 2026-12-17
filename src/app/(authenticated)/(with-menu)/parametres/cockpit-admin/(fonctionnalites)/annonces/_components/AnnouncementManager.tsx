"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement } from "react";

import { formatDate } from "@/app/utils/date.util";
import { Markdown } from "@/components/Markdown";
import { ANNOUNCEMENT_AUDIENCE_LABELS } from "@/constants";
import { useCockpitCrud } from "@/hooks/useCockpitCrud";
import {
  AnnouncementApiRead,
  AnnouncementApiWrite,
} from "@/schemas/api/announcement.schema";
import { AnnouncementStatus } from "@/types/announcement.type";

import { CockpitGroup } from "../../_components/CockpitGroup";
import { CockpitItemList } from "../../_components/CockpitItemList";
import { DeleteModal } from "../../_components/DeleteModal";
import { AnnouncementModal } from "./AnnouncementModal";

export const AnnouncementManager = ({ announcements }: Props): ReactElement => {
  const { itemModal, deleteModal, submitItem, confirmDelete, isSaving } =
    useCockpitCrud<AnnouncementApiRead, AnnouncementApiWrite>(
      "/api/announcements",
      { item: announcementModal, delete: announcementDeleteModal }
    );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Button iconId="fr-icon-add-line" onClick={() => itemModal.open(null)}>
          Ajouter une annonce
        </Button>
      </div>

      {announcements.length === 0 && (
        <p className="text-mention-grey">Aucune annonce n’a été publiée.</p>
      )}

      {AnnouncementStatus.map((status) => {
        const items = announcements.filter(
          (announcement) => announcement.status === status
        );
        return (
          items.length > 0 && (
            <CockpitGroup key={status} title={STATUS_TITLES[status]} level="h3">
              <CockpitItemList
                items={items}
                renderLabel={(announcement) => (
                  <>
                    <span className="block text-sm text-mention-grey">
                      {ANNOUNCEMENT_AUDIENCE_LABELS[announcement.audience]} ·{" "}
                      {formatAnnouncementPeriod(announcement)}
                    </span>
                    <Markdown
                      content={announcement.content}
                      className="[&_p]:mb-0"
                    />
                  </>
                )}
                onEdit={itemModal.open}
                onDelete={deleteModal.open}
              />
            </CockpitGroup>
          )
        );
      })}

      <AnnouncementModal
        modal={announcementModal}
        announcement={itemModal.target}
        openCount={itemModal.openCount}
        isSaving={isSaving}
        onSubmit={submitItem}
      />
      <DeleteModal
        modal={announcementDeleteModal}
        title="Supprimer l’annonce"
        message="L’annonce sera retirée du tableau de bord pour tous les utilisateurs."
        itemLabel={deleteModal.target?.content ?? null}
        isSaving={isSaving}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

const formatAnnouncementPeriod = ({
  startDate,
  endDate,
}: Pick<AnnouncementApiRead, "startDate" | "endDate">): string => {
  if (startDate && endDate) {
    return `Du ${formatDate(startDate)} au ${formatDate(endDate)}`;
  }
  if (startDate) {
    return `À partir du ${formatDate(startDate)}`;
  }
  if (endDate) {
    return `Jusqu’au ${formatDate(endDate)}`;
  }
  return "Sans limite de durée";
};

const STATUS_TITLES: Record<AnnouncementStatus, string> = {
  EN_COURS: "En cours",
  PROGRAMMEE: "Programmées",
  TERMINEE: "Terminées",
};

const announcementModal = createModal({
  id: "announcement-modal",
  isOpenedByDefault: false,
});

const announcementDeleteModal = createModal({
  id: "announcement-delete-modal",
  isOpenedByDefault: false,
});

type Props = {
  announcements: AnnouncementApiRead[];
};
