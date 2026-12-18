import { NextRequest, NextResponse } from "next/server";

import { refusePendingAccount } from "@/app/api/users/user.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { parseId } from "@/app/utils/string.util";
import { assertAgentsManagementAccess } from "@/lib/casl/admin.ability";
import { getSessionUser } from "@/lib/next-auth/session";
import { pendingAccountApiUpdateSchema } from "@/schemas/api/pending-account.schema";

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
    pendingAccountApiUpdateSchema.parse(await request.json());

    await refusePendingAccount(id, request.method);

    return NextResponse.json("Utilisateur refusé", { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
