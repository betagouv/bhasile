"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";

import {
  faqCategoryFormSchema,
  FaqCategoryFormValues,
} from "@/schemas/forms/base/faq.schema";

import {
  CockpitModal,
  CockpitModalInstance,
} from "../../_components/CockpitModal";

export const FaqCategoryRenameModal = ({
  modal,
  category,
  openCount,
  isSaving,
  onSubmit,
}: Props): ReactElement => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FaqCategoryFormValues>({
    resolver: zodResolver(faqCategoryFormSchema),
    defaultValues: { newCategory: "" },
  });

  useEffect(() => {
    reset({ newCategory: category ?? "" });
  }, [category, openCount, reset]);

  const submit = handleSubmit(async ({ newCategory }) => {
    if (category !== null && (await onSubmit(category, newCategory))) {
      modal.close();
    }
  });

  return (
    <CockpitModal
      modal={modal}
      title="Renommer la catégorie"
      confirmLabel="Renommer"
      isSaving={isSaving}
      onConfirm={submit}
    >
      <Input
        label="Nom de la catégorie"
        hintText="Si ce nom est déjà celui d’une autre catégorie, les deux seront fusionnées"
        nativeInputProps={register("newCategory")}
        state={errors.newCategory ? "error" : "default"}
        stateRelatedMessage={errors.newCategory?.message}
      />
    </CockpitModal>
  );
};

type Props = {
  modal: CockpitModalInstance;
  category: string | null;
  openCount: number;
  isSaving: boolean;
  onSubmit: (category: string, newCategory: string) => Promise<boolean>;
};
