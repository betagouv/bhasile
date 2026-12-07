"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement } from "react";

import { buildLink } from "@/app/utils/ressources.util";
import { DownloadLink } from "@/components/DownloadLink";
import { useCockpitSave } from "@/hooks/useCockpitSave";
import { useFaqDocuments } from "@/hooks/useFaqDocuments";
import { useModalTarget } from "@/hooks/useModalTarget";
import { FaqDocumentFormValues } from "@/schemas/forms/base/faq.schema";
import { LinkedFaqDocument } from "@/types/ressources.type";
import { groupByAlphabetical } from "@/utils/group.util";

import { CockpitGroup } from "../../_components/CockpitGroup";
import { CockpitItemList } from "../../_components/CockpitItemList";
import { DeleteModal } from "../../_components/DeleteModal";
import { FaqDocumentModal } from "./FaqDocumentModal";

export const FaqDocumentManager = ({ faqDocuments }: Props): ReactElement => {
  const { addFaqDocument, deleteFaqDocument } = useFaqDocuments();
  const { save, isSaving } = useCockpitSave("faq-documents-save");
  const addModal = useModalTarget(faqDocumentModal);
  const deleteModal = useModalTarget<LinkedFaqDocument>(faqDocumentDeleteModal);

  const submitDocument = (values: FaqDocumentFormValues): Promise<boolean> =>
    save(() => addFaqDocument(values), faqDocumentModal);

  const confirmDelete = (): Promise<boolean> =>
    save(
      () => deleteFaqDocument(deleteModal.target!.id),
      faqDocumentDeleteModal
    );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Button iconId="fr-icon-add-line" onClick={() => addModal.open(null)}>
          Ajouter un document
        </Button>
      </div>

      {faqDocuments.length === 0 && (
        <p className="text-mention-grey">La FAQ ne contient aucun document.</p>
      )}

      {groupByAlphabetical(faqDocuments, ({ block }) => block).map(
        ({ key: block, items: blockDocuments }) => (
          <CockpitGroup key={block} title={block} level="h3">
            {groupByAlphabetical(blockDocuments, ({ tab }) => tab).map(
              ({ key: tab, items: tabDocuments }) => (
                <CockpitGroup key={tab} title={tab} level="h4">
                  {groupByAlphabetical(
                    tabDocuments,
                    ({ section }) => section
                  ).map(({ key: section, items: sectionDocuments }) => {
                    const list = (
                      <CockpitItemList
                        items={sectionDocuments}
                        renderLabel={(faqDocument) => (
                          <DownloadLink link={buildLink(faqDocument)} />
                        )}
                        onDelete={deleteModal.open}
                      />
                    );
                    return section === null ? (
                      <div key="">{list}</div>
                    ) : (
                      <CockpitGroup key={section} title={section} level="h5">
                        {list}
                      </CockpitGroup>
                    );
                  })}
                </CockpitGroup>
              )
            )}
          </CockpitGroup>
        )
      )}

      <FaqDocumentModal
        modal={faqDocumentModal}
        openCount={addModal.openCount}
        faqDocuments={faqDocuments}
        isSaving={isSaving}
        onSubmit={submitDocument}
      />
      <DeleteModal
        modal={faqDocumentDeleteModal}
        title="Supprimer le document"
        message="Le document sera retiré de la page Modèles et ressources pour tous les utilisateurs."
        itemLabel={deleteModal.target?.label ?? null}
        isSaving={isSaving}
        onConfirm={confirmDelete}
      />
    </div>
  );
};

const faqDocumentModal = createModal({
  id: "faq-document-modal",
  isOpenedByDefault: false,
});

const faqDocumentDeleteModal = createModal({
  id: "faq-document-delete-modal",
  isOpenedByDefault: false,
});

type Props = {
  faqDocuments: LinkedFaqDocument[];
};
