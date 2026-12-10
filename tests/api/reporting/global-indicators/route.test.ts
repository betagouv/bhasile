import { NextRequest } from "next/server";
import { createGlobalIndicatorsValues } from "tests/test-utils/factories/reporting.factory";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PUT } from "@/app/api/reporting/global-indicators/route";

const mockGetServerSession = vi.fn();
const mockSaveGlobalIndicators = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

vi.mock("@/app/api/reporting/reporting.service", () => ({
  saveGlobalIndicators: (...args: unknown[]) =>
    mockSaveGlobalIndicators(...args),
}));

const put = (body: unknown) =>
  PUT(
    new NextRequest("http://localhost/api/reporting/global-indicators", {
      method: "PUT",
      body: JSON.stringify(body),
    })
  );

describe("PUT /api/reporting/global-indicators", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it("refuse un agent qui n'est pas super admin", async () => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await put(createGlobalIndicatorsValues())).status).toBe(403);
    expect(mockSaveGlobalIndicators).not.toHaveBeenCalled();
  });

  it.each([
    ["une note au-dessus de 10", { notePriseEnMain: 10.5 }],
    ["une note à deux décimales", { noteGainTemps: 7.25 }],
    ["une note négative", { noteClarteInfos: -1 }],
    ["un budget négatif", { budgetAnnuel: -100 }],
    ["un budget au-delà du plafond", { budgetAnnuel: 1e40 }],
    ["une note non numérique", { noteGainTemps: "abc" }],
  ])("rejette %s", async (_, overrides) => {
    const response = await put({
      ...createGlobalIndicatorsValues(),
      ...overrides,
    });

    expect(response.status).toBe(400);
    expect(mockSaveGlobalIndicators).not.toHaveBeenCalled();
  });

  it("enregistre les indicateurs, champs vides compris", async () => {
    const response = await put({
      ...createGlobalIndicatorsValues(),
      noteGainTemps: "8,4",
      noteAmeliorationPilotage: "",
    });

    expect(response.status).toBe(200);
    expect(mockSaveGlobalIndicators).toHaveBeenCalledWith(
      createGlobalIndicatorsValues()
    );
  });
});
