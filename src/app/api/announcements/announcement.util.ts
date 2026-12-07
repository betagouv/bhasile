import { startOfNextUtcDay, startOfUtcDay } from "@/app/utils/date.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { AnnouncementStatus } from "@/types/announcement.type";

export const announcementNotFound = (): DomainError =>
  new DomainError("Annonce introuvable", 404);

export const getAnnouncementStatus = (
  { startDate, endDate }: { startDate: Date | null; endDate: Date | null },
  now: Date
): AnnouncementStatus => {
  if (startDate && startDate >= startOfNextUtcDay(now)) {
    return "PROGRAMMEE";
  }
  if (endDate && endDate < startOfUtcDay(now)) {
    return "TERMINEE";
  }
  return "EN_COURS";
};
