"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";

import { FaqApiType } from "@/schemas/api/faq.schema";
import { faqFormSchema, FaqFormValues } from "@/schemas/forms/base/faq.schema";

import { CategoryField } from "../../_components/CategoryField";
import {
  CockpitModal,
  CockpitModalInstance,
} from "../../_components/CockpitModal";
import { MarkdownField } from "../../_components/MarkdownField";

export const FaqItemModal = ({
  modal,
  faqItem,
  openCount,
  categories,
  isSaving,
  onSubmit,
}: Props): ReactElement => {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<FaqFormValues>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: EMPTY_FAQ_ITEM,
  });
  useEffect(() => {
    reset(faqItem ?? EMPTY_FAQ_ITEM);
  }, [faqItem, openCount, reset]);

  return (
    <CockpitModal
      modal={modal}
      title={faqItem ? "Modifier la question" : "Ajouter une question"}
      size="large"
      confirmLabel="Enregistrer"
      isSaving={isSaving}
      onConfirm={handleSubmit(onSubmit)}
    >
      <CategoryField
        key={openCount}
        control={control}
        name="category"
        legend="Catégorie"
        hintText="Une catégorie correspond à un onglet de la FAQ"
        newOptionLabel="Nouvelle catégorie"
        categories={categories}
      />
      <Input
        label="Question"
        nativeInputProps={register("question")}
        state={errors.question ? "error" : "default"}
        stateRelatedMessage={errors.question?.message}
      />
      <MarkdownField
        control={control}
        name="contentMarkdown"
        label="Réponse"
        rows={8}
      />
    </CockpitModal>
  );
};

const EMPTY_FAQ_ITEM: FaqFormValues = {
  question: "",
  category: "",
  contentMarkdown: "",
};

type Props = {
  modal: CockpitModalInstance;
  faqItem: FaqApiType | null;
  openCount: number;
  categories: string[];
  isSaving: boolean;
  onSubmit: (values: FaqFormValues) => Promise<boolean>;
};
