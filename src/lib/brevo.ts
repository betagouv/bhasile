import { randomUUID } from "node:crypto";

const BREVO_API_URL = "https://api.brevo.com/v3";
const BREVO_TIMEOUT_MS = 10_000;

const fetchBrevo = (
  apiKey: string,
  path: string,
  init?: { method: "POST"; body: string }
): Promise<Response> =>
  fetch(`${BREVO_API_URL}${path}`, {
    ...init,
    headers: {
      "api-key": apiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    signal: AbortSignal.timeout(BREVO_TIMEOUT_MS),
  });

export const postToBrevo = async (
  apiKey: string,
  path: string,
  body: unknown
): Promise<Response> => {
  const response = await fetchBrevo(apiKey, path, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(
      `Brevo a refusé ${path} (${response.status}) : ${await response.text()}`
    );
  }
  return response;
};

export const isBrevoApiKeyValid = async (apiKey: string): Promise<boolean> =>
  (await fetchBrevo(apiKey, "/account")).ok;

export const sendTemplateEmail = async (
  apiKey: string | undefined,
  { to, templateId, params }: TemplateEmail
): Promise<string> => {
  if (!apiKey || templateId === null) {
    return logTemplateEmail({ to, templateId, params });
  }
  const response = await postToBrevo(apiKey, "/smtp/email", {
    templateId,
    to: [{ email: to }],
    params,
  });
  const { messageId } = (await response.json()) as { messageId: string };
  return messageId;
};

// Hors prod, une configuration incomplète journalise le mail : tout le chemin (regroupement, trace, reprise) s'exécute
const logTemplateEmail = (email: TemplateEmail): string => {
  if (process.env.IS_PRODUCTION === "true") {
    throw new Error(
      "Envoi Brevo impossible : clé API Brevo ou identifiant du template manquant"
    );
  }
  console.log("✉️ Mail journalisé, non envoyé :", JSON.stringify(email));
  return `log-${randomUUID()}`;
};

type TemplateEmail = {
  to: string;
  templateId: number | null;
  params: Record<string, unknown>;
};
