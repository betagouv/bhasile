import { createAnnouncementValues } from "tests/test-utils/factories/announcement.factory";
import {
  createNationalAgent,
  createOperateurUser,
} from "tests/test-utils/factories/session-user.factory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  editAnnouncement,
  getActiveAnnouncements,
  removeAnnouncement,
} from "@/app/api/announcements/announcement.service";
import { AnnouncementAudience } from "@/generated/prisma/enums";

const mockFindAnnouncement = vi.fn();
const mockFindAnnouncements = vi.fn();
const mockFindAnnouncementsForAudiences = vi.fn();
const mockUpdateAnnouncement = vi.fn();
const mockDeleteAnnouncement = vi.fn();

vi.mock("@/app/api/announcements/announcement.repository", () => ({
  findAnnouncement: (...args: unknown[]) => mockFindAnnouncement(...args),
  findAnnouncements: (...args: unknown[]) => mockFindAnnouncements(...args),
  findAnnouncementsForAudiences: (...args: unknown[]) =>
    mockFindAnnouncementsForAudiences(...args),
  updateAnnouncement: (...args: unknown[]) => mockUpdateAnnouncement(...args),
  deleteAnnouncement: (...args: unknown[]) => mockDeleteAnnouncement(...args),
}));

describe("announcement.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["la modification", () => editAnnouncement(3, createAnnouncementValues())],
    ["la suppression", () => removeAnnouncement(3)],
  ])("rejette %s d'une annonce introuvable", async (_, call) => {
    mockFindAnnouncement.mockResolvedValue(null);

    await expect(call()).rejects.toMatchObject({
      message: "Annonce introuvable",
      status: 404,
    });
    expect(mockUpdateAnnouncement).not.toHaveBeenCalled();
    expect(mockDeleteAnnouncement).not.toHaveBeenCalled();
  });

  it("ne garde que les annonces en cours pour le tableau de bord", async () => {
    vi.stubEnv("NEXT_PUBLIC_EMULATED_NOW", "2026-12-07T08:00:00.000Z");
    mockFindAnnouncementsForAudiences.mockResolvedValue([
      {
        id: 1,
        content: "En cours",
        startDate: null,
        endDate: new Date("2026-12-07T12:00:00.000Z"),
      },
      {
        id: 2,
        content: "Programmée",
        startDate: new Date("2026-12-08T12:00:00.000Z"),
        endDate: null,
      },
    ]);

    expect(await getActiveAnnouncements(createNationalAgent())).toEqual([
      expect.objectContaining({ id: 1, status: "EN_COURS" }),
    ]);
  });

  it.each([
    ["un agent", createNationalAgent(), AnnouncementAudience.AGENTS],
    ["un opérateur", createOperateurUser(), AnnouncementAudience.OPERATEURS],
  ])(
    "ne cherche que les annonces destinées à %s ou à tous",
    async (_, user, audience) => {
      mockFindAnnouncementsForAudiences.mockResolvedValue([]);

      await getActiveAnnouncements(user);

      expect(mockFindAnnouncementsForAudiences).toHaveBeenCalledWith([
        audience,
        AnnouncementAudience.TOUS,
      ]);
    }
  );
});
