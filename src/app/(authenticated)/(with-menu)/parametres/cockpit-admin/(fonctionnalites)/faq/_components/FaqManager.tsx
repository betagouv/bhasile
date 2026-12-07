"use client";

import Button from "@codegouvfr/react-dsfr/Button";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { ReactElement } from "react";

import { useCockpitSave } from "@/hooks/useCockpitSave";
import { useFaq } from "@/hooks/useFaq";
import { useModalTarget } from "@/hooks/useModalTarget";
import { FaqApiType } from "@/schemas/api/faq.schema";
import { FaqFormValues } from "@/schemas/forms/base/faq.schema";
import { groupByAlphabetical } from "@/utils/group.util";

import { CockpitGroup } from "../../_components/CockpitGroup";
import { CockpitItemList } from "../../_components/CockpitItemList";
import { DeleteModal } from "../../_components/DeleteModal";
import {
  FaqCategoryRenameModal,
  faqCategoryRenameModal,
} from "./FaqCategoryRenameModal";
import { FaqItemModal } from "./FaqItemModal";

export const FaqManager = ({ faqItems }: Props): ReactElement => {
  const { addFaqItem, updateFaqItem, deleteFaqItem, renameFaqCategory } =
    useFaq();
  const { save, isSaving } = useCockpitSave("faq-save");
  const itemModal = useModalTarget<FaqApiType>(faqItemModal);
  const deleteModal = useModalTarget<FaqApiType>(faqDeleteModal);
  const renameModal = useModalTarget<string>(faqCategoryRenameModal);

  const categoryGroups = groupByAlphabetical(
    faqItems,
    (faqItem) => faqItem.category
  );

  const submitFaqItem = (values: FaqFormValues): Promise<boolean> =>
    save(
      () =>
        itemModal.target
          ? updateFaqItem(itemModal.target.id, values)
          : addFaqItem(values),
      faqItemModal
    );

  const confirmDelete = (): Promise<boolean> =>
    save(() => deleteFaqItem(deleteModal.target!.id), faqDeleteModal);

  const submitCategoryRename = (
    category: string,
    newCategory: string
  ): Promise<boolean> =>
    save(() => renameFaqCategory({ category, newCategory }));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Button iconId="fr-icon-add-line" onClick={() => itemModal.open(null)}>
          Ajouter une question
        </Button>
      </div>

      {categoryGroups.length === 0 && (
        <p className="text-mention-grey">La FAQ ne contient aucune question.</p>
      )}

      {categoryGroups.map(({ key: category, items }) => (
        <CockpitGroup
          key={category}
          title={category}
          level="h3"
          onRename={() => renameModal.open(category)}
        >
          <CockpitItemList
            items={items}
            renderLabel={(faqItem) => faqItem.question}
            onEdit={itemModal.open}
            onDelete={deleteModal.open}
          />
        </CockpitGroup>
      ))}

      <FaqItemModal
        modal={faqItemModal}
        faqItem={itemModal.target}
        openCount={itemModal.openCount}
        categories={categoryGroups.map(({ key }) => key)}
        isSaving={isSaving}
        onSubmit={submitFaqItem}
      />
      <DeleteModal
        modal={faqDeleteModal}
        title="Supprimer la question"
        message="La question sera retirée de la FAQ pour tous les utilisateurs."
        itemLabel={deleteModal.target?.question ?? null}
        isSaving={isSaving}
        onConfirm={confirmDelete}
      />
      <FaqCategoryRenameModal
        category={renameModal.target}
        openCount={renameModal.openCount}
        isSaving={isSaving}
        onSubmit={submitCategoryRename}
      />
    </div>
  );
};

const faqItemModal = createModal({
  id: "faq-item-modal",
  isOpenedByDefault: false,
});

const faqDeleteModal = createModal({
  id: "faq-delete-modal",
  isOpenedByDefault: false,
});

type Props = {
  faqItems: FaqApiType[];
};
