import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { parseId } from "@/app/utils/string.util";
import { assertCockpitAdminAccess } from "@/lib/casl/admin.ability";
import { getSessionUser } from "@/lib/next-auth/session";

export const cockpitAdminRoute =
  <Args extends unknown[]>(handler: (...args: Args) => Promise<NextResponse>) =>
  async (...args: Args): Promise<NextResponse> => {
    try {
      assertCockpitAdminAccess(await getSessionUser());
      return await handler(...args);
    } catch (error) {
      return apiErrorResponse(error);
    }
  };

export const parseIdParam = async (
  params: Promise<{ id: string }>,
  notFound: () => DomainError
): Promise<number> => {
  const id = parseId((await params).id);
  if (id === null) {
    throw notFound();
  }
  return id;
};

export type IdRouteContext = { params: Promise<{ id: string }> };
