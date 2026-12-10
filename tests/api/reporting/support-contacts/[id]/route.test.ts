import { NextRequest } from "next/server";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PUT } from "@/app/api/reporting/support-contacts/[id]/route";
import { DomainError } from "@/app/utils/domain-error.util";

const mockGetServerSession = vi.fn();
const mockEditSupportContact = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/reporting/reporting.service", () => ({
  editSupportContact: (...args: unknown[]) => mockEditSupportContact(...args),
  supportContactNotFound: () => new DomainError("Mois introuvable", 404),
}));

const put = (id: string, body: unknown = SUPPORT_CONTACT) =>
  PUT(
    new NextRequest(`http://localhost/api/reporting/support-contacts/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  );

const SUPPORT_CONTACT = { phoneCallsCount: 2, emailsCount: 5, notes: " " };

describe("PUT /api/reporting/support-contacts/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it("refuse un agent qui n'est pas super admin", async () => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await put("3")).status).toBe(403);
    expect(mockEditSupportContact).not.toHaveBeenCalled();
  });

  it("renvoie une 404 pour un identifiant invalide", async () => {
    expect((await put("abc")).status).toBe(404);
    expect(mockEditSupportContact).not.toHaveBeenCalled();
  });

  it.each([
    ["un nombre d'appels négatif", { phoneCallsCount: -1 }],
    ["un nombre de mails décimal", { emailsCount: 2.5 }],
  ])("rejette %s", async (_, overrides) => {
    expect((await put("3", { ...SUPPORT_CONTACT, ...overrides })).status).toBe(
      400
    );
    expect(mockEditSupportContact).not.toHaveBeenCalled();
  });

  it("met à jour le mois, notes vides ramenées à null", async () => {
    expect((await put("3")).status).toBe(200);
    expect(mockEditSupportContact).toHaveBeenCalledWith(3, {
      phoneCallsCount: 2,
      emailsCount: 5,
      notes: null,
    });
  });
});
