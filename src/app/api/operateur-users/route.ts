import { NextRequest, NextResponse } from "next/server";

import { addOperateurUser } from "@/app/api/operateur-users/operateur-user.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { assertAgentsManagementAccess } from "@/lib/casl/admin.ability";
import { getSessionUser } from "@/lib/next-auth/session";
import { operateurUserApiCreateSchema } from "@/schemas/api/operateur-user.schema";

export async function POST(request: NextRequest) {
  try {
    assertAgentsManagementAccess(await getSessionUser());
    const input = operateurUserApiCreateSchema.parse(await request.json());

    await addOperateurUser(input, request.method);

    return NextResponse.json("Compte opérateur ajouté avec succès", {
      status: 201,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
