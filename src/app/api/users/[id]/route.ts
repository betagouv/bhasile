import { NextRequest, NextResponse } from "next/server";

import { refuseUnassignedAccount } from "@/app/api/users/user.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { parseId } from "@/app/utils/string.util";
import { assertAgentsManagementAccess } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { unassignedAccountApiUpdateSchema } from "@/schemas/api/unassigned-account.schema";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAgentsManagementAccess(await getSessionUser());
    const id = parseId((await params).id);
    if (id === null) {
      throw new DomainError("Utilisateur en attente introuvable", 404);
    }
    unassignedAccountApiUpdateSchema.parse(await request.json());

    await refuseUnassignedAccount(id, request.method);

    return NextResponse.json("Utilisateur refusé", { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
