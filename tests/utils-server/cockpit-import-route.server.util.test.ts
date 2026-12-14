// @vitest-environment node

import { NextRequest } from "next/server";
import {
  createNationalAgent,
  createSessionUser,
} from "tests/test-utils/factories/session-user.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DomainError } from "@/app/utils/domain-error.util";
import { generateCockpitImportRoute } from "@/utils-server/cockpit-import-route.server.util";

const mockGetServerSession = vi.fn();
const mockProcessImportFile = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));

vi.mock("@/lib/next-auth/auth", () => ({ authOptions: {} }));

const POST = generateCockpitImportRoute(mockProcessImportFile);

const XLSX_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const buildRequest = (file?: File, month?: string): NextRequest => {
  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }
  if (month) {
    formData.append("month", month);
  }
  return new NextRequest("http://localhost/api/imports", {
    method: "POST",
    body: formData,
  });
};

const spreadsheet = new File(["contenu"], "Liste 10.25.xlsx", {
  type: XLSX_TYPE,
});

describe("generateCockpitImportRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: createSessionUser({ isSuperAdmin: true }),
    });
  });

  it("refuse l'import à un agent qui n'est pas super admin", async () => {
    mockGetServerSession.mockResolvedValue({ user: createNationalAgent() });

    expect((await POST(buildRequest(spreadsheet))).status).toBe(403);
    expect(mockProcessImportFile).not.toHaveBeenCalled();
  });

  it("rejette un fichier qui n'est pas un tableur", async () => {
    const pdf = new File(["%PDF"], "liste.pdf", { type: "application/pdf" });

    expect((await POST(buildRequest(pdf))).status).toBe(400);
    expect(mockProcessImportFile).not.toHaveBeenCalled();
  });

  it("transmet le fichier et le mois confirmé au service, puis renvoie son résultat", async () => {
    const result = { summary: "1 structure importée" };
    mockProcessImportFile.mockResolvedValue(result);

    const response = await POST(buildRequest(spreadsheet, "2025-09"));

    expect(await response.json()).toEqual(result);
    expect(mockProcessImportFile).toHaveBeenCalledWith({
      buffer: expect.any(Buffer),
      fileName: "Liste 10.25.xlsx",
      month: "2025-09",
    });
  });

  it("transmet un mois nul quand le formulaire n'en envoie pas", async () => {
    mockProcessImportFile.mockResolvedValue({ summary: "" });

    await POST(buildRequest(spreadsheet));

    expect(mockProcessImportFile).toHaveBeenCalledWith(
      expect.objectContaining({ month: null })
    );
  });

  it("rejette un mois mal formé", async () => {
    expect((await POST(buildRequest(spreadsheet, "2025-13"))).status).toBe(400);
    expect(mockProcessImportFile).not.toHaveBeenCalled();
  });

  it("traduit une erreur métier du service en réponse HTTP", async () => {
    mockProcessImportFile.mockRejectedValue(
      new DomainError("Fichier illisible")
    );

    const response = await POST(buildRequest(spreadsheet));

    expect(response.status).toBe(400);
  });
});
