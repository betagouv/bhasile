import { NextRequest, NextResponse } from "next/server";

import { saveGlobalIndicators } from "@/app/api/reporting/reporting.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { assertCockpitAdminAccess } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { globalIndicatorsApiWriteSchema } from "@/schemas/api/reporting.schema";

export async function PUT(request: NextRequest) {
  try {
    assertCockpitAdminAccess(await getSessionUser());
    const input = globalIndicatorsApiWriteSchema.parse(await request.json());

    await saveGlobalIndicators(input);

    return NextResponse.json("Indicateurs globaux mis à jour avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
