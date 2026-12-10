import { ReactElement } from "react";

import { getAnnouncements } from "@/app/api/announcements/announcement.service";

import { AnnouncementManager } from "./_components/AnnouncementManager";

export default async function CockpitAdminAnnouncements(): Promise<ReactElement> {
  const announcements = await getAnnouncements();

  return <AnnouncementManager announcements={announcements} />;
}
