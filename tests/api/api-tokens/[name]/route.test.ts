import { NextRequest } from "next/server";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE, PUT } from "@/app/api/api-tokens/[name]/route";

const mockGetServerSession = vi.fn();
const mockSaveApiToken = vi.fn();
const mockRemoveApiToken = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/api-tokens/api-token.service", () => ({
  saveApiToken: (...args: unknown[]) => mockSaveApiToken(...args),
  removeApiToken: (...args: unknown[]) => mockRemoveApiToken(...args),
}));

const put = (name: string, body: unknown = { value: " nouveau-token " }) =>
  PUT(
    new NextRequest(`http://localhost/api/api-tokens/${name}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ name }) }
  );

const remove = (name: string) =>
  DELETE(
    new NextRequest(`http://localhost/api/api-tokens/${name}`, {
      method: "DELETE",
    }),
    { params: Promise.resolve({ name }) }
  );

describe("/api/api-tokens/[name]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it.each([
    ["PUT", put],
    ["DELETE", remove],
  ])("rejette en 401 un %s sans session", async (_, call) => {
    mockGetServerSession.mockResolvedValue(null);

    expect((await call("BREVO")).status).toBe(401);
  });

  it.each([
    ["PUT", put],
    ["DELETE", remove],
  ])(
    "rejette en 403 un %s d'un agent qui n'est pas super admin",
    async (_, call) => {
      mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

      expect((await call("BREVO")).status).toBe(403);
      expect(mockSaveApiToken).not.toHaveBeenCalled();
      expect(mockRemoveApiToken).not.toHaveBeenCalled();
    }
  );

  it("rejette en 404 un token inconnu", async () => {
    expect((await put("SENTRY")).status).toBe(404);
    expect(mockSaveApiToken).not.toHaveBeenCalled();
  });

  it("rejette une date d'expiration invalide", async () => {
    expect(
      (await put("BREVO", { value: "token", expiresAt: "30/06/2027" })).status
    ).toBe(400);
    expect(mockSaveApiToken).not.toHaveBeenCalled();
  });

  it("enregistre le token débarrassé des espaces superflus", async () => {
    const response = await put("DEMARCHES_NUMERIQUES");

    expect(response.status).toBe(200);
    expect(mockSaveApiToken).toHaveBeenCalledWith(
      "DEMARCHES_NUMERIQUES",
      { value: "nouveau-token" },
      expect.any(String)
    );
  });
});
