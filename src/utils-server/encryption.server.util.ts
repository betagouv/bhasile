import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

export const encrypt = (value: string): string => {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), ciphertext]
    .map((part) => part.toString("base64"))
    .join(":");
};

export const decrypt = (encryptedValue: string): string => {
  const [iv, authTag, ciphertext] = encryptedValue
    .split(":")
    .map((part) => Buffer.from(part, "base64"));
  const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
};

const getEncryptionKey = (): Buffer => {
  const key = Buffer.from(process.env.SECRETS_ENCRYPTION_KEY ?? "", "base64");
  if (key.length !== KEY_LENGTH) {
    throw new Error(
      "SECRETS_ENCRYPTION_KEY doit contenir 32 octets encodés en base64 (openssl rand -base64 32)"
    );
  }
  return key;
};
