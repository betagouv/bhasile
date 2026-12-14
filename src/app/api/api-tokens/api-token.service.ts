import { createApiTokenEvent } from "@/app/api/user-actions/user-action.service";
import { findUserIdByEmail } from "@/app/api/users/user.repository";
import { normalizeEmail } from "@/app/api/users/user.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { ApiTokenName } from "@/generated/prisma/enums";
import {
  ApiTokenApiRead,
  ApiTokenApiWrite,
} from "@/schemas/api/api-token.schema";
import { decrypt, encrypt } from "@/utils-server/encryption.server.util";

import {
  deleteApiToken,
  findApiToken,
  findApiTokens,
  upsertApiToken,
} from "./api-token.repository";
import { getApiTokenLabel, isApiTokenValid } from "./api-token.util";

export const getApiTokenValue = async (
  name: ApiTokenName
): Promise<string | undefined> => {
  const apiToken = await findApiToken(name);
  if (!apiToken) {
    return undefined;
  }
  try {
    return decrypt(apiToken.encryptedValue);
  } catch (error) {
    throw new Error(
      `Token ${getApiTokenLabel(name)} illisible : SECRETS_ENCRYPTION_KEY absente ou différente de celle de l'enregistrement, ressaisir le token dans le cockpit admin`,
      { cause: error }
    );
  }
};

export const getRequiredApiTokenValue = async (
  name: ApiTokenName
): Promise<string> => {
  const value = await getApiTokenValue(name);
  if (!value) {
    throw new Error(`Token ${getApiTokenLabel(name)} absent du cockpit admin`);
  }
  return value;
};

export const getApiTokens = async (): Promise<ApiTokenApiRead[]> => {
  const apiTokens = await findApiTokens();

  return Object.values(ApiTokenName).map((name) => {
    const label = getApiTokenLabel(name);
    const apiToken = apiTokens.find((token) => token.name === name);
    if (apiToken) {
      return {
        name,
        label,
        isConfigured: true,
        last4: apiToken.last4,
        expiresAt: apiToken.expiresAt?.toISOString() ?? null,
        updatedAt: apiToken.updatedAt.toISOString(),
        updatedByName:
          apiToken.updatedBy?.name || apiToken.updatedBy?.email || null,
      };
    }
    return {
      name,
      label,
      isConfigured: false,
      last4: null,
      expiresAt: null,
      updatedAt: null,
      updatedByName: null,
    };
  });
};

export const saveApiToken = async (
  name: ApiTokenName,
  { value, expiresAt }: ApiTokenApiWrite,
  email: string
): Promise<void> => {
  const user = await findUserIdByEmail(normalizeEmail(email));
  if (!user) {
    throw new DomainError("Utilisateur introuvable", 401);
  }
  if (!(await isApiTokenValid(name, value))) {
    throw new DomainError(
      `${getApiTokenLabel(name)} refuse ce token, ou le service est injoignable`,
      400
    );
  }

  await upsertApiToken(name, {
    encryptedValue: encrypt(value),
    last4: value.slice(-4),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    updatedById: user.id,
  });
  await createApiTokenEvent("PUT", { name });
};

export const removeApiToken = async (name: ApiTokenName): Promise<void> => {
  const { count } = await deleteApiToken(name);
  if (count === 0) {
    throw new DomainError("Aucun token enregistré dans le cockpit", 404);
  }
  await createApiTokenEvent("DELETE", { name });
};
