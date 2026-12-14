import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { decrypt, encrypt } from "@/utils-server/encryption.server.util";

const KEY = Buffer.alloc(32, 1).toString("base64");
const OTHER_KEY = Buffer.alloc(32, 2).toString("base64");

describe("encryption.server.util", () => {
  beforeEach(() => {
    vi.stubEnv("SECRETS_ENCRYPTION_KEY", KEY);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("retrouve la valeur chiffrée", () => {
    expect(decrypt(encrypt("token-secret"))).toBe("token-secret");
  });

  it("ne laisse pas la valeur en clair et chiffre différemment à chaque appel", () => {
    const first = encrypt("token-secret");

    expect(first).not.toContain("token-secret");
    expect(first).not.toBe(encrypt("token-secret"));
  });

  it("rejette une valeur modifiée en base", () => {
    const [iv, authTag, ciphertext] = encrypt("token-secret").split(":");
    const tampered = Buffer.from(ciphertext, "base64");
    tampered[0] ^= 1;

    expect(() =>
      decrypt([iv, authTag, tampered.toString("base64")].join(":"))
    ).toThrow();
  });

  it("rejette une valeur chiffrée avec une autre clé", () => {
    const encryptedValue = encrypt("token-secret");
    vi.stubEnv("SECRETS_ENCRYPTION_KEY", OTHER_KEY);

    expect(() => decrypt(encryptedValue)).toThrow();
  });

  it("refuse de chiffrer sans clé de 32 octets", () => {
    vi.stubEnv("SECRETS_ENCRYPTION_KEY", "trop-courte");

    expect(() => encrypt("token-secret")).toThrow("SECRETS_ENCRYPTION_KEY");
  });
});
