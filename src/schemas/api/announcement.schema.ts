import { z } from "zod";

import { nullishFrenchDateToISO } from "@/app/utils/zodCustomFields";
import { AnnouncementAudience } from "@/generated/prisma/enums";
import { AnnouncementStatus } from "@/types/announcement.type";

export const announcementApiWriteSchema = z
  .object({
    content: z.string().trim().min(1, { error: "Le message est requis" }),
    audience: z.enum(AnnouncementAudience),
    startDate: nullishFrenchDateToISO(),
    endDate: nullishFrenchDateToISO(),
  })
  .refine(
    ({ startDate, endDate }) => !startDate || !endDate || startDate <= endDate,
    {
      error: "La date de fin ne peut pas précéder la date de début",
      path: ["endDate"],
    }
  );

export type AnnouncementApiWrite = z.infer<typeof announcementApiWriteSchema>;

export type AnnouncementApiWriteClient = z.input<
  typeof announcementApiWriteSchema
>;

export type AnnouncementApiRead = {
  id: number;
  content: string;
  audience: AnnouncementAudience;
  startDate: Date | null;
  endDate: Date | null;
  status: AnnouncementStatus;
};
