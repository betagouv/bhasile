import prisma from "@/lib/prisma";
import { AnnouncementApiWrite } from "@/schemas/api/announcement.schema";

export const findAnnouncements = () =>
  prisma.announcement.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, content: true, startDate: true, endDate: true },
  });

export const findAnnouncement = (id: number) =>
  prisma.announcement.findUnique({ where: { id }, select: { id: true } });

export const createAnnouncement = (data: AnnouncementApiWrite) =>
  prisma.announcement.create({ data });

export const updateAnnouncement = (id: number, data: AnnouncementApiWrite) =>
  prisma.announcement.update({ where: { id }, data });

export const deleteAnnouncement = (id: number) =>
  prisma.announcement.delete({ where: { id } });
