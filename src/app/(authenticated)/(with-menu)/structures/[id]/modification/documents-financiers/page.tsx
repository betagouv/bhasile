"use client";
import { useState } from "react";

import { DocumentsFinanciers } from "@/app/components/forms/finance/documents/DocumentsFinanciers";
import FormWrapper, {
  FooterButtonType,
} from "@/app/components/forms/FormWrapper";
import { LeaveModificationModal } from "@/app/components/forms/LeaveModificationModal";
import { ModificationTitle } from "@/app/components/forms/ModificationTitle";
import { useAgentFormHandling } from "@/app/hooks/useAgentFormHandling";
import { getDefaultValues } from "@/app/utils/default-values.util";
import { filterDocumentsFinanciersForApi } from "@/app/utils/file-upload.util";
import { useStructureContext } from "@/contexts/StructureContext";
import {
  DocumentsFinanciersFlexibleFormValues,
  getDocumentsFinanciersStrictSchema,
} from "@/schemas/forms/base/documentFinancier.schema";

export default function ModificationDocumentsFinanciers() {
  const { structure } = useStructureContext();

  const { handleSubmit } = useAgentFormHandling({
    nextRoute: `/structures/${structure.id}`,
  });
  const [shouldOpenModal, setShouldOpenModal] = useState(false);

  const onSubmit = async (data: DocumentsFinanciersFlexibleFormValues) => {
    await handleSubmit({
      id: structure.id,
      documentsFinanciers: filterDocumentsFinanciersForApi(
        data.documentsFinanciers
      ),
    });
  };

  return (
    <>
      <ModificationTitle
        step="Documents financiers"
        handleCancel={() => setShouldOpenModal(true)}
      />
      <FormWrapper
        schema={getDocumentsFinanciersStrictSchema(structure)}
        defaultValues={getDefaultValues({ structure })}
        submitButtonText="Valider"
        handleCancel={() => setShouldOpenModal(true)}
        availableFooterButtons={[
          FooterButtonType.CANCEL,
          FooterButtonType.SUBMIT,
        ]}
        onSubmit={onSubmit}
        className="border-2 border-solid border-(--text-title-blue-france)"
      >
        <h2 className="text-xl font-bold mb-8 text-title-blue-france">
          Documents administratifs et financiers transmis par l’opérateur
        </h2>
        <DocumentsFinanciers className="mb-6" hasAccordion />
      </FormWrapper>
      <LeaveModificationModal
        resetRoute={`/structures/${structure.id}`}
        shouldOpen={shouldOpenModal}
        setShouldOpen={setShouldOpenModal}
      />
    </>
  );
}
