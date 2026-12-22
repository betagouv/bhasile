import { ReactElement } from "react";

import { getActiveAnnouncements } from "@/app/api/announcements/announcement.service";
import { SessionUser } from "@/types/global";

import { AnnouncementsCarousel } from "./AnnouncementsCarousel";

export const AnnouncementsBlock = async ({
  user,
}: Props): Promise<ReactElement | null> => {
  const announcements = await getActiveAnnouncements(user);

  if (announcements.length === 0) {
    return null;
  }

  return <AnnouncementsCarousel announcements={announcements} />;
};

type Props = {
  user: SessionUser | undefined;
};
