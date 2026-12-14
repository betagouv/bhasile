import { DomainError } from "@/app/utils/domain-error.util";
import { ApiTokenName } from "@/generated/prisma/enums";
import { isBrevoApiKeyValid } from "@/lib/brevo";
import { isDemarchesNumeriquesTokenValid } from "@/lib/demarches-numeriques";
import { apiTokenNameSchema } from "@/schemas/api/api-token.schema";

const API_TOKEN_SPECS: Record<ApiTokenName, ApiTokenSpec> = {
  DEMARCHES_NUMERIQUES: {
    label: "Démarche Numérique",
    envVariable: "DEMARCHES_NUMERIQUES_TOKEN",
    isValid: isDemarchesNumeriquesTokenValid,
  },
  BREVO: {
    label: "Brevo",
    envVariable: "BREVO_API_KEY",
    isValid: isBrevoApiKeyValid,
  },
};

// TODO : supprimer ce repli une fois les tokens saisis dans le cockpit en prod
export const getEnvApiToken = (name: ApiTokenName): string | undefined =>
  process.env[API_TOKEN_SPECS[name].envVariable] || undefined;

export const isApiTokenValid = async (
  name: ApiTokenName,
  value: string
): Promise<boolean> => {
  try {
    return await API_TOKEN_SPECS[name].isValid(value);
  } catch {
    return false;
  }
};

export const getApiTokenLabel = (name: ApiTokenName): string =>
  API_TOKEN_SPECS[name].label;

export const getLast4 = (value: string): string => value.slice(-4);

export const parseApiTokenName = async (
  params: Promise<{ name: string }>
): Promise<ApiTokenName> => {
  const result = apiTokenNameSchema.safeParse((await params).name);
  if (!result.success) {
    throw new DomainError("Token inconnu", 404);
  }
  return result.data;
};

type ApiTokenSpec = {
  label: string;
  envVariable: string;
  isValid: (value: string) => Promise<boolean>;
};
