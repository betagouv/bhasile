import { NextRequest, NextResponse } from "next/server";

import {
  removeApiToken,
  saveApiToken,
} from "@/app/api/api-tokens/api-token.service";
import { parseApiTokenName } from "@/app/api/api-tokens/api-token.util";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { assertCockpitAdminAccess } from "@/lib/casl/admin.ability";
import { getSessionUser } from "@/lib/next-auth/session";
import { apiTokenApiWriteSchema } from "@/schemas/api/api-token.schema";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const user = await getSessionUser();
    assertCockpitAdminAccess(user);
    const name = await parseApiTokenName(params);
    const input = apiTokenApiWriteSchema.parse(await request.json());

    await saveApiToken(name, input, user!.email);

    return NextResponse.json("Token enregistré avec succès", { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    assertCockpitAdminAccess(await getSessionUser());
    const name = await parseApiTokenName(params);

    await removeApiToken(name);

    return NextResponse.json("Token supprimé avec succès", { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
