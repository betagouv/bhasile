import { NextRequest } from "next/server";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PUT } from "@/app/api/operateur-users/[id]/route";
import { POST } from "@/app/api/operateur-users/route";

const mockGetServerSession = vi.fn();
const mockAddOperateurUser = vi.fn();
const mockUpdateOperateurUserAccess = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/operateur-users/operateur-user.service", () => ({
  addOperateurUser: (...args: unknown[]) => mockAddOperateurUser(...args),
  updateOperateurUserAccess: (...args: unknown[]) =>
    mockUpdateOperateurUserAccess(...args),
}));

const request = (url: string, method: string, body: unknown) =>
  new NextRequest(`http://localhost${url}`, {
    method,
    body: JSON.stringify(body),
  });

const validAccess = {
  operateurId: 4,
  grants: [{ scope: "NATIONAL", role: "LECTEUR" }],
};

const routes = [
  [
    "l'ajout d'un compte opérateur",
    () =>
      POST(
        request("/api/operateur-users", "POST", {
          email: "theo@adoma.fr",
          ...validAccess,
        })
      ),
  ],
  [
    "la mise à jour d'un compte opérateur",
    () =>
      PUT(
        request("/api/operateur-users/30", "PUT", {
          status: "ACTIVATED",
          ...validAccess,
        }),
        { params: Promise.resolve({ id: "30" }) }
      ),
  ],
] as const;

describe("routes des comptes opérateur", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it.each(routes)("accepte %s pour un superadmin", async (_, call) => {
    expect((await call()).status).toBeLessThan(300);
  });

  it.each(routes)("refuse %s à un agent en 403", async (_, call) => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await call()).status).toBe(403);
  });

  it.each(routes)("refuse %s sans session en 401", async (_, call) => {
    mockGetServerSession.mockResolvedValue(null);

    expect((await call()).status).toBe(401);
  });

  it("refuse en 400 un compte sans accès", async () => {
    const response = await POST(
      request("/api/operateur-users", "POST", {
        email: "theo@adoma.fr",
        operateurId: 4,
        grants: [],
      })
    );

    expect(response.status).toBe(400);
    expect(mockAddOperateurUser).not.toHaveBeenCalled();
  });
});
