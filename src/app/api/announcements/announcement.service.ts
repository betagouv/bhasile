import { getNow } from "@/app/utils/now.util";
import {
  AnnouncementApiRead,
  AnnouncementApiWrite,
} from "@/schemas/api/announcement.schema";

import {
  createAnnouncement,
  deleteAnnouncement,
  findAnnouncement,
  findAnnouncements,
  updateAnnouncement,
} from "./announcement.repository";
import {
  announcementNotFound,
  getAnnouncementStatus,
} from "./announcement.util";

export const getAnnouncements = async (): Promise<AnnouncementApiRead[]> => {
  const now = getNow();
  const announcements = await findAnnouncements();

  return announcements.map((announcement) => ({
    ...announcement,
    status: getAnnouncementStatus(announcement, now),
  }));
};

export const getActiveAnnouncements = async (): Promise<
  AnnouncementApiRead[]
> => (await getAnnouncements()).filter(({ status }) => status === "EN_COURS");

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

const assertAnnouncementExists = async (id: number): Promise<void> => {
  if (!(await findAnnouncement(id))) {
    throw announcementNotFound();
  }
};
