import { NextRequest } from "next/server";
import { createFaqDocumentValues } from "tests/test-utils/factories/faq-document.factory";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/faq/documents/route";

const mockGetServerSession = vi.fn();
const mockAddFaqDocument = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/faq/documents/faq-document.service", () => ({
  addFaqDocument: (...args: unknown[]) => mockAddFaqDocument(...args),
}));

const post = (body: unknown) =>
  POST(
    new NextRequest("http://localhost/api/faq/documents", {
      method: "POST",
      body: JSON.stringify(body),
    })
  );

describe("POST /api/faq/documents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it("refuse un agent qui n'est pas super admin", async () => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await post(createFaqDocumentValues())).status).toBe(403);
    expect(mockAddFaqDocument).not.toHaveBeenCalled();
  });

  it.each([
    ["sans fichier ni lien", { url: null, fileUpload: null }],
    ["avec un fichier et un lien", { url: "https://webinaire.gouv.fr" }],
    [
      "avec un lien qui n'est pas web",
      { url: "javascript:alert(1)", fileUpload: null },
    ],
  ])("rejette un document %s", async (_, overrides) => {
    expect((await post(createFaqDocumentValues(overrides))).status).toBe(400);
    expect(mockAddFaqDocument).not.toHaveBeenCalled();
  });

  it("crée le document, débarrassé des espaces superflus", async () => {
    const response = await post(
      createFaqDocumentValues({ tab: " Actes administratifs " })
    );

    expect(response.status).toBe(201);
    expect(mockAddFaqDocument).toHaveBeenCalledWith(createFaqDocumentValues());
  });
});
