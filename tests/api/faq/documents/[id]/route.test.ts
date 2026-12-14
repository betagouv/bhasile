import { NextRequest } from "next/server";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE } from "@/app/api/faq/documents/[id]/route";

const mockGetServerSession = vi.fn();
const mockRemoveFaqDocument = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/faq/documents/faq-document.service", () => ({
  removeFaqDocument: (...args: unknown[]) => mockRemoveFaqDocument(...args),
}));

const remove = (id: string) =>
  DELETE(
    new NextRequest(`http://localhost/api/faq/documents/${id}`, {
      method: "DELETE",
    }),
    { params: Promise.resolve({ id }) }
  );

describe("/api/faq/documents/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it("refuse un agent qui n'est pas super admin", async () => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await remove("3")).status).toBe(403);
    expect(mockRemoveFaqDocument).not.toHaveBeenCalled();
  });

  it("renvoie une 404 pour un identifiant invalide", async () => {
    expect((await remove("abc")).status).toBe(404);
    expect(mockRemoveFaqDocument).not.toHaveBeenCalled();
  });

  it("supprime le document", async () => {
    expect((await remove("3")).status).toBe(200);
    expect(mockRemoveFaqDocument).toHaveBeenCalledWith(3);
  });
});
