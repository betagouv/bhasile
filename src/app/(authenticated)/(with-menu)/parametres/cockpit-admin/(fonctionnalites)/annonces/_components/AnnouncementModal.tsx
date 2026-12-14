"use client";

import Input from "@codegouvfr/react-dsfr/Input";
import { zodResolver } from "@hookform/resolvers/zod";
import { ReactElement, useEffect } from "react";
import { useForm } from "react-hook-form";

import { toCivilDate } from "@/app/utils/date.util";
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
  startDate: announcement?.startDate ? toCivilDate(announcement.startDate) : "",
  endDate: announcement?.endDate ? toCivilDate(announcement.endDate) : "",
});

type Props = {
  modal: CockpitModalInstance;
  announcement: AnnouncementApiRead | null;
  openCount: number;
  isSaving: boolean;
  onSubmit: (values: AnnouncementApiWrite) => Promise<boolean>;
};
