import { AnnouncementAudience } from "@/generated/prisma/enums";
import {
  AnnouncementApiRead,
  AnnouncementApiWrite,
} from "@/schemas/api/announcement.schema";

export const createAnnouncementValues = (
  overrides: Partial<AnnouncementApiWrite> = {}
): AnnouncementApiWrite => ({
  content: "La campagne d’actualisation est ouverte.",
  audience: AnnouncementAudience.AGENTS,
  startDate: "2026-12-01T12:00:00.000Z",
  endDate: "2026-12-31T12:00:00.000Z",
  ...overrides,
});

export const createAnnouncementApiRead = (
  overrides: Partial<AnnouncementApiRead> = {}
): AnnouncementApiRead => ({
  id: 1,
  content: "La campagne d’actualisation est ouverte.",
  audience: AnnouncementAudience.AGENTS,
  startDate: new Date("2026-12-01T12:00:00.000Z"),
  endDate: new Date("2026-12-31T12:00:00.000Z"),
  status: "EN_COURS",
  ...overrides,
});
