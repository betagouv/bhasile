"use client";

import { useParams } from "next/navigation";
import { z } from "zod";

import { CustomNotice } from "@/app/components/common/CustomNotice";
import { AutoSave } from "@/app/components/forms/AutoSave";
import { DocumentsFinanciers } from "@/app/components/forms/finance/documents/DocumentsFinanciers";
import FormWrapper, {
  FooterButtonType,
} from "@/app/components/forms/FormWrapper";
import { useActualisationFormHandling } from "@/app/hooks/useActualisationFormHandling";
import { getActualisationDefaultValues } from "@/app/utils/default-values.util";
import { filterDocumentsFinanciersForApi } from "@/app/utils/file-upload.util";
import { useStructureContext } from "@/contexts/StructureContext";
import {
  DocumentsFinanciersFlexibleFormValues,
  DocumentsFinanciersFlexibleSchema,
  getDocumentsFinanciersStrictSchema,
} from "@/schemas/forms/base/documentFinancier.schema";

import { ActualisationTabs } from "../_components/ActualisationTabs";

const currentStep = "02-documents-financiers";

export default function ActualisationDocumentsFinanciers() {
  const { structure } = useStructureContext();
  const year = Number(useParams().year);

  const defaultValues = getActualisationDefaultValues({ structure });

  const strictSchema = getDocumentsFinanciersStrictSchema(structure);

  const { canAccessNextStep, handleAutoSave, handleValidateStep } =
    useActualisationFormHandling({
      year,
      currentStep,
    });

  const onAutoSave = async (data: DocumentsFinanciersFlexibleFormValues) => {
    await handleAutoSave(
      {
        documentsFinanciers: filterDocumentsFinanciersForApi(
          data.documentsFinanciers
        ),
      },
      strictSchema,
      data
    );
  };

  const onSubmit = async (
    data: z.infer<ReturnType<typeof getDocumentsFinanciersStrictSchema>>
  ) => {
    await handleValidateStep({
      documentsFinanciers: filterDocumentsFinanciersForApi(
        (data as DocumentsFinanciersFlexibleFormValues).documentsFinanciers
      ),
    });
  };

  return (
    <div>
      <ActualisationTabs currentStep={currentStep} year={year} />
      <FormWrapper
        schema={strictSchema}
        defaultValues={defaultValues}
        submitButtonText={
          canAccessNextStep ? "Valider" : "Enregistrer et revenir à la fiche"
        }
        availableFooterButtons={[FooterButtonType.SUBMIT]}
        onSubmit={onSubmit}
        className="rounded-t-none"
        showAutoSaveMention
      >
        <AutoSave
          schema={DocumentsFinanciersFlexibleSchema}
          onSave={onAutoSave}
        />
        {!canAccessNextStep && (
          <CustomNotice
            severity="info"
            className="mb-6"
            description="Les étapes suivantes de l'actualisation sont complétées par votre DDETS. Une fois vos documents enregistrés, vous reviendrez sur la fiche de la structure."
          />
        )}
        <DocumentsFinanciers className="mb-6" />
      </FormWrapper>
    </div>
  );
}
