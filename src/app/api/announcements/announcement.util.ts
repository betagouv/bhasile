import { startOfNextUtcDay, startOfUtcDay } from "@/app/utils/date.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { AnnouncementAudience } from "@/generated/prisma/enums";
import { isOperateurDashboardUser } from "@/lib/casl/dashboard.ability";
import { AnnouncementStatus } from "@/types/announcement.type";
import { SessionPermissions } from "@/types/global";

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

export const getAnnouncementAudiences = (
  user: SessionPermissions | undefined
): AnnouncementAudience[] => [
  isOperateurDashboardUser(user)
    ? AnnouncementAudience.OPERATEURS
    : AnnouncementAudience.AGENTS,
  AnnouncementAudience.TOUS,
];
