import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getApiTokens,
  getApiTokenValue,
  getRequiredApiTokenValue,
  removeApiToken,
  saveApiToken,
} from "@/app/api/api-tokens/api-token.service";
import { ApiTokenName } from "@/generated/prisma/enums";
import { decrypt, encrypt } from "@/utils-server/encryption.server.util";

const mockFindApiToken = vi.fn();
const mockFindApiTokens = vi.fn();
const mockUpsertApiToken = vi.fn();
const mockDeleteApiToken = vi.fn();
const mockFindUserIdByEmail = vi.fn();
const mockCreateApiTokenEvent = vi.fn();
const mockIsDemarchesNumeriquesTokenValid = vi.fn();

vi.mock("@/app/api/api-tokens/api-token.repository", () => ({
  findApiToken: (...args: unknown[]) => mockFindApiToken(...args),
  findApiTokens: (...args: unknown[]) => mockFindApiTokens(...args),
  upsertApiToken: (...args: unknown[]) => mockUpsertApiToken(...args),
  deleteApiToken: (...args: unknown[]) => mockDeleteApiToken(...args),
}));

vi.mock("@/app/api/users/user.repository", () => ({
  findUserIdByEmail: (...args: unknown[]) => mockFindUserIdByEmail(...args),
}));

vi.mock("@/app/api/user-actions/user-action.service", () => ({
  createApiTokenEvent: (...args: unknown[]) => mockCreateApiTokenEvent(...args),
}));

vi.mock("@/lib/demarches-numeriques", () => ({
  isDemarchesNumeriquesTokenValid: (...args: unknown[]) =>
    mockIsDemarchesNumeriquesTokenValid(...args),
}));

vi.mock("@/lib/brevo", () => ({
  isBrevoApiKeyValid: vi.fn(),
}));

const KEY = Buffer.alloc(32, 1).toString("base64");

describe("api-token.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("SECRETS_ENCRYPTION_KEY", KEY);
    mockFindUserIdByEmail.mockResolvedValue({ id: 7 });
    mockIsDemarchesNumeriquesTokenValid.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("getApiTokenValue", () => {
    it("déchiffre le token enregistré dans le cockpit", async () => {
      mockFindApiToken.mockResolvedValue({
        encryptedValue: encrypt("token-cockpit"),
      });

      expect(await getApiTokenValue(ApiTokenName.DEMARCHES_NUMERIQUES)).toBe(
        "token-cockpit"
      );
    });

    it("ne renvoie rien sans token enregistré, sauf exigé", async () => {
      mockFindApiToken.mockResolvedValue(null);

      expect(await getApiTokenValue(ApiTokenName.BREVO)).toBeUndefined();
      await expect(
        getRequiredApiTokenValue(ApiTokenName.BREVO)
      ).rejects.toThrow("Token Brevo absent du cockpit admin");
    });

    it("échoue franchement sur un token illisible avec la clé courante", async () => {
      mockFindApiToken.mockResolvedValue({
        encryptedValue: encrypt("token-cockpit"),
      });
      vi.stubEnv(
        "SECRETS_ENCRYPTION_KEY",
        Buffer.alloc(32, 2).toString("base64")
      );

      await expect(
        getApiTokenValue(ApiTokenName.DEMARCHES_NUMERIQUES)
      ).rejects.toThrow("Token Démarche Numérique illisible");
    });
  });

  describe("getApiTokens", () => {
    it("décrit chaque token sans jamais exposer sa valeur", async () => {
      mockFindApiTokens.mockResolvedValue([
        {
          name: ApiTokenName.DEMARCHES_NUMERIQUES,
          encryptedValue: encrypt("token-cockpit"),
          last4: "kpit",
          expiresAt: null,
          updatedAt: new Date("2026-12-14T10:00:00.000Z"),
          updatedBy: { name: "Admin", email: "admin@test.fr" },
        },
      ]);

      const apiTokens = await getApiTokens();

      expect(apiTokens).toEqual([
        expect.objectContaining({
          name: ApiTokenName.DEMARCHES_NUMERIQUES,
          isConfigured: true,
          last4: "kpit",
          updatedByName: "Admin",
        }),
        expect.objectContaining({
          name: ApiTokenName.BREVO,
          isConfigured: false,
          last4: null,
        }),
      ]);
      expect(JSON.stringify(apiTokens)).not.toContain("token-cockpit");
      expect(JSON.stringify(apiTokens)).not.toContain("encryptedValue");
    });
  });

  describe("saveApiToken", () => {
    it("chiffre le token testé et trace le remplacement sans sa valeur", async () => {
      await saveApiToken(
        ApiTokenName.DEMARCHES_NUMERIQUES,
        { value: "nouveau-token", expiresAt: "2027-06-30" },
        "admin@test.fr"
      );

      const [name, data] = mockUpsertApiToken.mock.calls[0];
      expect(name).toBe(ApiTokenName.DEMARCHES_NUMERIQUES);
      expect(data).toEqual({
        encryptedValue: expect.not.stringContaining("nouveau-token"),
        last4: "oken",
        expiresAt: new Date("2027-06-30"),
        updatedById: 7,
      });
      expect(decrypt(data.encryptedValue)).toBe("nouveau-token");
      expect(mockCreateApiTokenEvent).toHaveBeenCalledWith("PUT", {
        name: ApiTokenName.DEMARCHES_NUMERIQUES,
      });
    });

    it.each([
      ["refusé par le service", () => Promise.resolve(false)],
      ["dont le test échoue", () => Promise.reject(new Error("timeout"))],
    ])("rejette un token %s", async (_, isValid) => {
      mockIsDemarchesNumeriquesTokenValid.mockImplementation(isValid);

      await expect(
        saveApiToken(
          ApiTokenName.DEMARCHES_NUMERIQUES,
          { value: "mauvais-token" },
          "admin@test.fr"
        )
      ).rejects.toMatchObject({
        status: 400,
        message: expect.stringContaining("réseaux autorisés du token"),
      });
      expect(mockUpsertApiToken).not.toHaveBeenCalled();
    });
  });

  describe("removeApiToken", () => {
    it("rejette la suppression d'un token absent du cockpit", async () => {
      mockDeleteApiToken.mockResolvedValue({ count: 0 });

      await expect(removeApiToken(ApiTokenName.BREVO)).rejects.toMatchObject({
        status: 404,
      });
      expect(mockCreateApiTokenEvent).not.toHaveBeenCalled();
    });
  });
});
