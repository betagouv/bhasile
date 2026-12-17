import { Prisma } from "@/generated/prisma/client";
import { AnnouncementAudience } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";
import { AnnouncementApiWrite } from "@/schemas/api/announcement.schema";

const announcementSelect = {
  id: true,
  content: true,
  audience: true,
  startDate: true,
  endDate: true,
} satisfies Prisma.AnnouncementSelect;

const announcementOrderBy = [
  { createdAt: "desc" },
  { id: "desc" },
] satisfies Prisma.AnnouncementOrderByWithRelationInput[];

export const findAnnouncements = () =>
  prisma.announcement.findMany({
    orderBy: announcementOrderBy,
    select: announcementSelect,
  });

export const findAnnouncementsForAudiences = (
  audiences: AnnouncementAudience[]
) =>
  prisma.announcement.findMany({
    where: { audience: { in: audiences } },
    orderBy: announcementOrderBy,
    select: announcementSelect,
  });

export const findAnnouncement = (id: number) =>
  prisma.announcement.findUnique({ where: { id }, select: { id: true } });

export const createAnnouncement = (data: AnnouncementApiWrite) =>
  prisma.announcement.create({ data });

export const updateAnnouncement = (id: number, data: AnnouncementApiWrite) =>
  prisma.announcement.update({ where: { id }, data });

export const deleteAnnouncement = (id: number) =>
  prisma.announcement.delete({ where: { id } });
