"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { createModal } from "@codegouvfr/react-dsfr/Modal";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";

import { formatMonthLabel } from "@/app/utils/date.util";
import { SupportContactApiRead } from "@/schemas/api/reporting.schema";
import {
  supportContactFormSchema,
  SupportContactFormValues,
} from "@/schemas/forms/base/reporting.schema";

export const SupportContactModal = ({
  supportContact,
  openCount,
  isSaving,
  onSubmit,
}: Props): ReactElement => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(supportContactFormSchema),
  });
  useEffect(() => {
    reset({
      phoneCallsCount: supportContact?.phoneCallsCount ?? null,
      emailsCount: supportContact?.emailsCount ?? null,
      notes: supportContact?.notes ?? null,
    });
  }, [supportContact, openCount, reset]);

  const submit = handleSubmit(async (values) => {
    if (supportContact && (await onSubmit(supportContact.id, values))) {
      supportContactModal.close();
    }
  });

  return (
    <supportContactModal.Component
      title={
        supportContact
          ? `Contacts support : ${formatMonthLabel(supportContact.month)}`
          : "Contacts support"
      }
      buttons={[
        { doClosesModal: true, children: "Annuler", type: "button" },
        {
          doClosesModal: false,
          children: "Enregistrer",
          type: "button",
          disabled: isSaving,
          onClick: submit,
        },
      ]}
    >
      <Input
        label="Appels"
        nativeInputProps={{
          ...register("phoneCallsCount"),
          type: "number",
          min: 0,
          step: 1,
        }}
        state={errors.phoneCallsCount ? "error" : "default"}
        stateRelatedMessage={errors.phoneCallsCount?.message}
      />
      <Input
        label="Mails"
        nativeInputProps={{
          ...register("emailsCount"),
          type: "number",
          min: 0,
          step: 1,
        }}
        state={errors.emailsCount ? "error" : "default"}
        stateRelatedMessage={errors.emailsCount?.message}
      />
      <Input
        label="Notes"
        textArea
        nativeTextAreaProps={{ ...register("notes"), rows: 4 }}
        state={errors.notes ? "error" : "default"}
        stateRelatedMessage={errors.notes?.message}
      />
    </supportContactModal.Component>
  );
};

export const supportContactModal = createModal({
  id: "support-contact-modal",
  isOpenedByDefault: false,
});

type Props = {
  supportContact: SupportContactApiRead | null;
  openCount: number;
  isSaving: boolean;
  onSubmit: (id: number, values: SupportContactFormValues) => Promise<boolean>;
};
