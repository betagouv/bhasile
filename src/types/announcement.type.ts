export const AnnouncementStatus = [
  "EN_COURS",
  "PROGRAMMEE",
  "TERMINEE",
] as const;

export type AnnouncementStatus = (typeof AnnouncementStatus)[number];
