import { DomainError } from "@/app/utils/domain-error.util";
import { ApiTokenName } from "@/generated/prisma/enums";
import { isBrevoApiKeyValid } from "@/lib/brevo";
import { isDemarchesNumeriquesTokenValid } from "@/lib/demarches-numeriques";
import { apiTokenNameSchema } from "@/schemas/api/api-token.schema";

const API_TOKEN_SPECS: Record<ApiTokenName, ApiTokenSpec> = {
  DEMARCHES_NUMERIQUES: {
    label: "Démarche Numérique",
    refusalHints:
      "le token doit avoir accès aux démarches EIG et HUDA → CADA, et l’adresse IP du serveur doit faire partie des réseaux autorisés du token",
    isValid: isDemarchesNumeriquesTokenValid,
  },
  BREVO: {
    label: "Brevo",
    refusalHints:
      "l’adresse IP du serveur doit être autorisée dans Brevo (Security → Authorised IPs)",
    isValid: isBrevoApiKeyValid,
  },
};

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

export const getApiTokenRefusalMessage = (name: ApiTokenName): string =>
  `${API_TOKEN_SPECS[name].label} refuse ce token, ou le service est injoignable. Vérifier le token, puis que les conditions suivantes sont bien remplies : ${API_TOKEN_SPECS[name].refusalHints}.`;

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
  refusalHints: string;
  isValid: (value: string) => Promise<boolean>;
};
