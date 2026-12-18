import { NextRequest, NextResponse } from "next/server";

import { updateOperateurUserAccess } from "@/app/api/operateur-users/operateur-user.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { DomainError } from "@/app/utils/domain-error.util";
import { parseId } from "@/app/utils/string.util";
import { assertAgentsManagementAccess } from "@/lib/casl/admin.ability";
import { getSessionUser } from "@/lib/next-auth/session";
import { operateurUserApiUpdateSchema } from "@/schemas/api/operateur-user.schema";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertAgentsManagementAccess(await getSessionUser());
    const id = parseId((await params).id);
    if (id === null) {
      throw new DomainError("Compte opérateur introuvable", 404);
    }
    const input = operateurUserApiUpdateSchema.parse(await request.json());

    await updateOperateurUserAccess(id, input, request.method);

    return NextResponse.json("Accès mis à jour avec succès", { status: 200 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
