"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { RadioButtons } from "@codegouvfr/react-dsfr/RadioButtons";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";

import { toCivilDate } from "@/app/utils/date.util";
import { ANNOUNCEMENT_AUDIENCE_LABELS } from "@/constants";
import { AnnouncementAudience } from "@/generated/prisma/enums";
import {
  AnnouncementApiRead,
  AnnouncementApiWrite,
  AnnouncementApiWriteClient,
  announcementApiWriteSchema,
} from "@/schemas/api/announcement.schema";

import {
  CockpitModal,
  CockpitModalInstance,
} from "../../_components/CockpitModal";
import { MarkdownField } from "../../_components/MarkdownField";

export const AnnouncementModal = ({
  modal,
  announcement,
  openCount,
  isSaving,
  onSubmit,
}: Props): ReactElement => {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<AnnouncementApiWriteClient, unknown, AnnouncementApiWrite>({
    resolver: zodResolver(announcementApiWriteSchema),
    defaultValues: toFormValues(null),
  });
  useEffect(() => {
    reset(toFormValues(announcement));
  }, [announcement, openCount, reset]);

  return (
    <CockpitModal
      modal={modal}
      title={announcement ? "Modifier l’annonce" : "Ajouter une annonce"}
      size="large"
      confirmLabel="Enregistrer"
      isSaving={isSaving}
      onConfirm={handleSubmit(onSubmit)}
    >
      <MarkdownField
        control={control}
        name="content"
        label="Message"
        rows={4}
      />
      <RadioButtons
        legend="Destinataires"
        orientation="horizontal"
        options={AUDIENCE_OPTIONS.map(({ value, label }) => ({
          label,
          nativeInputProps: { value, ...register("audience") },
        }))}
        state={errors.audience ? "error" : "default"}
        stateRelatedMessage={errors.audience?.message}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Input
          label="Date de début"
          hintText="Sans date, l’annonce s’affiche dès son enregistrement"
          nativeInputProps={{ type: "date", ...register("startDate") }}
          state={errors.startDate ? "error" : "default"}
          stateRelatedMessage={errors.startDate?.message}
        />
        <Input
          label="Date de fin"
          hintText="Sans date, l’annonce reste affichée jusqu’à sa suppression"
          nativeInputProps={{ type: "date", ...register("endDate") }}
          state={errors.endDate ? "error" : "default"}
          stateRelatedMessage={errors.endDate?.message}
        />
      </div>
    </CockpitModal>
  );
};

const toFormValues = (
  announcement: AnnouncementApiRead | null
): AnnouncementApiWriteClient => ({
  content: announcement?.content ?? "",
  audience: announcement?.audience ?? AnnouncementAudience.AGENTS,
  startDate: announcement?.startDate ? toCivilDate(announcement.startDate) : "",
  endDate: announcement?.endDate ? toCivilDate(announcement.endDate) : "",
});

const AUDIENCE_OPTIONS = Object.values(AnnouncementAudience).map((value) => ({
  value,
  label: ANNOUNCEMENT_AUDIENCE_LABELS[value],
}));

type Props = {
  modal: CockpitModalInstance;
  announcement: AnnouncementApiRead | null;
  openCount: number;
  isSaving: boolean;
  onSubmit: (values: AnnouncementApiWrite) => Promise<boolean>;
};
