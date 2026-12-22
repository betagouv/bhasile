import { NextRequest } from "next/server";
import { createAnnouncementValues } from "tests/test-utils/factories/announcement.factory";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE, PUT } from "@/app/api/announcements/[id]/route";
import { POST } from "@/app/api/announcements/route";

const mockGetServerSession = vi.fn();
const mockAddAnnouncement = vi.fn();
const mockEditAnnouncement = vi.fn();
const mockRemoveAnnouncement = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/announcements/announcement.service", () => ({
  addAnnouncement: (...args: unknown[]) => mockAddAnnouncement(...args),
  editAnnouncement: (...args: unknown[]) => mockEditAnnouncement(...args),
  removeAnnouncement: (...args: unknown[]) => mockRemoveAnnouncement(...args),
}));

const request = (method: string, id?: string, body?: unknown) => {
  const url = `http://localhost/api/announcements${id ? `/${id}` : ""}`;
  return new NextRequest(url, { method, body: JSON.stringify(body) });
};

const context = (id: string) => ({ params: Promise.resolve({ id }) });

const post = (body: unknown) => POST(request("POST", undefined, body));
const put = (id: string) =>
  PUT(request("PUT", id, createAnnouncementValues()), context(id));
const remove = (id: string) => DELETE(request("DELETE", id), context(id));

describe("/api/announcements", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it.each([
    ["POST", () => post(createAnnouncementValues())],
    ["PUT", () => put("3")],
    ["DELETE", () => remove("3")],
  ])("refuse %s à un agent qui n'est pas super admin", async (_, call) => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await call()).status).toBe(403);
  });

  it("crée l'annonce avec ses dates au jour et sans date vide", async () => {
    const response = await post({
      content: " Message ",
      audience: "OPERATEURS",
      startDate: "2026-12-01",
      endDate: "",
    });

    expect(response.status).toBe(201);
    expect(mockAddAnnouncement).toHaveBeenCalledWith({
      content: "Message",
      audience: "OPERATEURS",
      startDate: "2026-12-01T12:00:00.000Z",
      endDate: null,
    });
  });

  it("refuse une annonce sans destinataires", async () => {
    const response = await post({ content: "Message" });

    expect(response.status).toBe(400);
    expect(mockAddAnnouncement).not.toHaveBeenCalled();
  });

  it("renvoie une 404 pour un identifiant invalide", async () => {
    expect((await put("abc")).status).toBe(404);
    expect(mockEditAnnouncement).not.toHaveBeenCalled();
  });

  it("met à jour puis supprime l'annonce", async () => {
    expect((await put("3")).status).toBe(200);
    expect(mockEditAnnouncement).toHaveBeenCalledWith(
      3,
      createAnnouncementValues()
    );

    expect((await remove("3")).status).toBe(200);
    expect(mockRemoveAnnouncement).toHaveBeenCalledWith(3);
  });
});
