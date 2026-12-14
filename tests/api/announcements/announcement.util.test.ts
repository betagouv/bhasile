import { describe, expect, it } from "vitest";

import { getAnnouncementStatus } from "@/app/api/announcements/announcement.util";

const now = new Date("2026-07-15T08:00:00.000Z");
const day = (date: string): Date => new Date(`${date}T12:00:00.000Z`);

describe("getAnnouncementStatus", () => {
  it.each([
    ["sans dates", null, null, "EN_COURS"],
    ["qui commence aujourd'hui", day("2026-07-15"), null, "EN_COURS"],
    ["qui finit aujourd'hui", null, day("2026-07-15"), "EN_COURS"],
    ["qui commence demain", day("2026-07-16"), null, "PROGRAMMEE"],
    ["qui a fini hier", null, day("2026-07-14"), "TERMINEE"],
  ])("classe une annonce %s", (_, startDate, endDate, expectedStatus) => {
    expect(getAnnouncementStatus({ startDate, endDate }, now)).toBe(
      expectedStatus
    );
  });
});
