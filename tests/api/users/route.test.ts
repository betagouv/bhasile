import { NextRequest } from "next/server";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PUT } from "@/app/api/users/[id]/route";

const mockGetServerSession = vi.fn();
const mockRefusePendingAccount = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/users/user.service", () => ({
  refusePendingAccount: (...args: unknown[]) =>
    mockRefusePendingAccount(...args),
}));

const refuse = (id: string, body: unknown) =>
  PUT(
    new NextRequest(`http://localhost/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  );

describe("route utilisateur en attente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it("transmet le refus au service", async () => {
    const response = await refuse("30", { status: "DEACTIVATED" });

    expect(response.status).toBe(200);
    expect(mockRefusePendingAccount).toHaveBeenCalledWith(30, "PUT");
  });

  it.each([
    [
      "à un agent qui n'est pas super admin",
      createNationalAgent(),
      "30",
      { status: "DEACTIVATED" },
      403,
    ],
    [
      "pour un id invalide",
      createSessionUser({ isSuperAdmin: true }),
      "abc",
      { status: "DEACTIVATED" },
      404,
    ],
    [
      "un autre statut que le refus",
      createSessionUser({ isSuperAdmin: true }),
      "30",
      { status: "ACTIVATED" },
      400,
    ],
  ])("refuse %s", async (_, user, id, body, status) => {
    mockGetServerSession.mockResolvedValue({ user });

    expect((await refuse(id, body)).status).toBe(status);
    expect(mockRefusePendingAccount).not.toHaveBeenCalled();
  });
});
