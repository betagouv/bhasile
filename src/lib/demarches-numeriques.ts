const DN_API_URL = "https://demarche.numerique.gouv.fr/api/v2/graphql";

export const EIG_DEMARCHE_NUMBER = 98768;
export const HUDA_CADA_DEMARCHE_NUMBER = 128242;

const DN_TIMEOUT_MS = 10_000;

export const postToDemarchesNumeriques = (
  token: string,
  query: string,
  signal?: AbortSignal
): Promise<Response> =>
  fetch(DN_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query }),
    signal,
  });

export const isDemarchesNumeriquesTokenValid = async (
  token: string
): Promise<boolean> => {
  const results = await Promise.all(
    [EIG_DEMARCHE_NUMBER, HUDA_CADA_DEMARCHE_NUMBER].map(
      async (demarcheNumber) => {
        const response = await postToDemarchesNumeriques(
          token,
          `{ demarche(number: ${demarcheNumber}) { number } }`,
          AbortSignal.timeout(DN_TIMEOUT_MS)
        );
        if (!response.ok) {
          return false;
        }
        const { data, errors } = await response.json();
        return !errors && data?.demarche?.number === demarcheNumber;
      }
    )
  );
  return results.every(Boolean);
};
