"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { RadioButtons } from "@codegouvfr/react-dsfr/RadioButtons";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect, useId } from "react";
import { useController, useForm, useWatch } from "react-hook-form";

import { FileUploadBox } from "@/app/components/forms/FileUploadBox";
import { ALLOWED_MIME_TYPES } from "@/constants";
import { FaqDocumentApiRead } from "@/schemas/api/faq-document.schema";
import {
  faqDocumentFormSchema,
  FaqDocumentFormValues,
} from "@/schemas/forms/base/faq.schema";
import { groupByAlphabetical } from "@/utils/group.util";

import { CategoryField } from "../../_components/CategoryField";
import {
  CockpitModal,
  CockpitModalInstance,
} from "../../_components/CockpitModal";

export const FaqDocumentModal = ({
  modal,
  openCount,
  faqDocuments,
  isSaving,
  onSubmit,
}: Props): ReactElement => {
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<FaqDocumentFormValues>({
    resolver: zodResolver(faqDocumentFormSchema),
    defaultValues: EMPTY_FAQ_DOCUMENT,
  });
  useEffect(() => {
    reset(EMPTY_FAQ_DOCUMENT);
  }, [openCount, reset]);

  const [block, tab, url] = useWatch({
    control,
    name: ["block", "tab", "url"],
  });
  const { field: fileField } = useController({ control, name: "fileUpload" });
  const fileLabelId = useId();
  const isExternalLink = url !== null;

  const blockDocuments = faqDocuments.filter(
    (document) => document.block === block
  );
  const tabDocuments = blockDocuments.filter(
    (document) => document.tab === tab
  );

  const chooseExternalLink = (): void => {
    setValue("url", "");
    fileField.onChange(null);
  };

  return (
    <CockpitModal
      modal={modal}
      title="Ajouter un document"
      size="large"
      confirmLabel="Enregistrer"
      isSaving={isSaving}
      onConfirm={handleSubmit(onSubmit)}
    >
      <CategoryField
        key={`block-${openCount}`}
        control={control}
        name="block"
        legend="Bloc"
        newOptionLabel="Nouveau bloc"
        categories={listCategories(faqDocuments, (document) => document.block)}
      />
      <CategoryField
        key={`tab-${openCount}`}
        control={control}
        name="tab"
        legend="Onglet"
        newOptionLabel="Nouvel onglet"
        categories={listCategories(blockDocuments, (document) => document.tab)}
      />
      <CategoryField
        key={`section-${openCount}`}
        control={control}
        name="section"
        legend="Section"
        emptyOptionLabel="Aucune section"
        newOptionLabel="Nouvelle section"
        categories={listCategories(
          tabDocuments,
          (document) => document.section
        )}
      />
      <Input
        label="Libellé"
        nativeInputProps={register("label")}
        state={errors.label ? "error" : "default"}
        stateRelatedMessage={errors.label?.message}
      />
      <RadioButtons
        legend="Type de lien"
        name="linkType"
        orientation="horizontal"
        options={[
          {
            label: "Fichier",
            nativeInputProps: {
              checked: !isExternalLink,
              onChange: () => setValue("url", null),
            },
          },
          {
            label: "Lien externe",
            nativeInputProps: {
              checked: isExternalLink,
              onChange: chooseExternalLink,
            },
          },
        ]}
      />
      {isExternalLink ? (
        <Input
          label="Adresse du lien"
          hintText="Adresse complète, commençant par http:// ou https://"
          nativeInputProps={register("url")}
          state={errors.url ? "error" : "default"}
          stateRelatedMessage={errors.url?.message}
        />
      ) : (
        <div className="mb-6">
          <p id={fileLabelId} className="fr-label mb-2">
            Fichier
          </p>
          <FileUploadBox
            key={openCount}
            value={fileField.value ?? undefined}
            onUpload={({ key, originalName, fileSize }) =>
              fileField.onChange({ key, originalName, fileSize })
            }
            onDelete={() => fileField.onChange(null)}
            ariaLabelledBy={fileLabelId}
            accessibleLabel="Fichier du document"
            errorMessage={errors.fileUpload?.message}
            accept={ALLOWED_MIME_TYPES.join(",")}
          />
        </div>
      )}
    </CockpitModal>
  );
};

const listCategories = (
  faqDocuments: FaqDocumentApiRead[],
  getCategory: (faqDocument: FaqDocumentApiRead) => string | null
): string[] =>
  groupByAlphabetical(faqDocuments, getCategory).flatMap(
    ({ key }) => key ?? []
  );

const EMPTY_FAQ_DOCUMENT: FaqDocumentFormValues = {
  block: "",
  tab: "",
  section: null,
  label: "",
  url: null,
  fileUpload: null,
};

type Props = {
  modal: CockpitModalInstance;
  openCount: number;
  faqDocuments: FaqDocumentApiRead[];
  isSaving: boolean;
  onSubmit: (values: FaqDocumentFormValues) => Promise<boolean>;
};
