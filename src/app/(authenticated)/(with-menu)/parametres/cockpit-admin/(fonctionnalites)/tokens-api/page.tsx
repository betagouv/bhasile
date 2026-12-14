import { ReactElement } from "react";

import { getApiTokens } from "@/app/api/api-tokens/api-token.service";

import { ApiTokenManager } from "./_components/ApiTokenManager";

export default async function CockpitAdminApiTokens(): Promise<ReactElement> {
  const apiTokens = await getApiTokens();

  return <ApiTokenManager apiTokens={apiTokens} />;
}
