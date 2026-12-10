"use client";

import { useState } from "react";

import { CustomNotice } from "@/app/components/common/CustomNotice";
import { AdresseAdministrativeAndAntennes } from "@/app/components/forms/adresseAdministrativeAndAntenne/AdresseAdministrativeAndAntennes";
import { FieldSetContacts } from "@/app/components/forms/contacts/FieldSetContacts";
import { FieldSetDescription } from "@/app/components/forms/description/FieldSetDescription";
import { DnaAndFiness } from "@/app/components/forms/dnaAndFiness/DnaAndFiness";
import FormWrapper, {
  FooterButtonType,
} from "@/app/components/forms/FormWrapper";
import { LeaveModificationModal } from "@/app/components/forms/LeaveModificationModal";
import { ModificationTitle } from "@/app/components/forms/ModificationTitle";
import { useAgentFormHandling } from "@/app/hooks/useAgentFormHandling";
import { useCanUpdateStructure } from "@/app/hooks/useCanUpdateStructure";
import { transformAgentFormContactsToApiContacts } from "@/app/utils/contacts.util";
import { getDefaultValues } from "@/app/utils/default-values.util";
import { BHASILE_CONTACT_EMAIL } from "@/constants";
import { useStructureContext } from "@/contexts/StructureContext";
import {
  ModificationDescriptionFormValues,
  modificationDescriptionSchema,
  ModificationDescriptionWithoutContactsFormValues,
  modificationDescriptionWithoutContactsSchema,
} from "@/schemas/forms/modification/modificationDescription.schema";
import { FormKind } from "@/types/global";

export default function ModificationDescription() {
  const { structure } = useStructureContext();
  const canEditContacts = useCanUpdateStructure(structure);

  const { handleSubmit } = useAgentFormHandling({
    nextRoute: `/structures/${structure.id}`,
  });
  const [shouldOpenModal, setShouldOpenModal] = useState(false);

  const defaultValues = getDefaultValues({ structure });

  const onSubmit = (
    data:
      | ModificationDescriptionFormValues
      | ModificationDescriptionWithoutContactsFormValues
  ) => {
    handleSubmit({
      ...data,
      id: structure.id,
      contacts:
        canEditContacts && "contacts" in data
          ? transformAgentFormContactsToApiContacts(data.contacts)
          : undefined,
    });
  };
  return (
    <>
      <ModificationTitle
        step="Description"
        handleCancel={() => setShouldOpenModal(true)}
      />
      <FormWrapper
        schema={
          canEditContacts
            ? modificationDescriptionSchema
            : modificationDescriptionWithoutContactsSchema
        }
        defaultValues={defaultValues}
        onSubmit={onSubmit}
        mode="onChange"
        submitButtonText="Valider"
        handleCancel={() => setShouldOpenModal(true)}
        availableFooterButtons={[
          FooterButtonType.CANCEL,
          FooterButtonType.SUBMIT,
        ]}
        className="border-2 border-solid border-(--text-title-blue-france)"
      >
        <CustomNotice
          severity="warning"
          description={`Certaines données (date de création, code DNA, type de structure, opérateur) ne sont pas modifiables. Il y a une erreur ? Contactez-nous : ${BHASILE_CONTACT_EMAIL}`}
        />
        <FieldSetDescription formKind={FormKind.MODIFICATION} />
        <hr />
        <AdresseAdministrativeAndAntennes />
        <hr />
        <DnaAndFiness
          formKind={FormKind.MODIFICATION}
          entityId={{ structureId: structure.id }}
        />
        {canEditContacts && (
          <>
            <hr />
            <FieldSetContacts />
          </>
        )}
      </FormWrapper>
      <LeaveModificationModal
        resetRoute={`/structures/${structure.id}`}
        shouldOpen={shouldOpenModal}
        setShouldOpen={setShouldOpenModal}
      />
    </>
  );
}
