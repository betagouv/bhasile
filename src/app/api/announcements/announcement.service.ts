import { getNow } from "@/app/utils/now.util";
import {
  AnnouncementApiRead,
  AnnouncementApiWrite,
} from "@/schemas/api/announcement.schema";
import { SessionPermissions } from "@/types/global";

import {
  createAnnouncement,
  deleteAnnouncement,
  findAnnouncement,
  findAnnouncements,
  findAnnouncementsForAudiences,
  updateAnnouncement,
} from "./announcement.repository";
import {
  announcementNotFound,
  getAnnouncementAudiences,
  getAnnouncementStatus,
} from "./announcement.util";

export const getAnnouncements = async (): Promise<AnnouncementApiRead[]> =>
  withStatus(await findAnnouncements());

export const getActiveAnnouncements = async (
  user: SessionPermissions | undefined
): Promise<AnnouncementApiRead[]> => {
  const announcements = await findAnnouncementsForAudiences(
    getAnnouncementAudiences(user)
  );
  return withStatus(announcements).filter(
    ({ status }) => status === "EN_COURS"
  );
};

export const addAnnouncement = async (
  input: AnnouncementApiWrite
): Promise<void> => {
  await createAnnouncement(input);
};

export const editAnnouncement = async (
  id: number,
  input: AnnouncementApiWrite
): Promise<void> => {
  await assertAnnouncementExists(id);
  await updateAnnouncement(id, input);
};

export const removeAnnouncement = async (id: number): Promise<void> => {
  await assertAnnouncementExists(id);
  await deleteAnnouncement(id);
};

const withStatus = (
  announcements: Omit<AnnouncementApiRead, "status">[]
): AnnouncementApiRead[] => {
  const now = getNow();
  return announcements.map((announcement) => ({
    ...announcement,
    status: getAnnouncementStatus(announcement, now),
  }));
};

const assertAnnouncementExists = async (id: number): Promise<void> => {
  if (!(await findAnnouncement(id))) {
    throw announcementNotFound();
  }
};
