import { NextRequest, NextResponse } from "next/server";

import { editSupportContact } from "@/app/api/reporting/reporting.service";
import { parseSupportContactId } from "@/app/api/reporting/reporting.util";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { assertCockpitAdminAccess } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { supportContactApiWriteSchema } from "@/schemas/api/reporting.schema";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertCockpitAdminAccess(await getSessionUser());
    const id = await parseSupportContactId(params);
    const input = supportContactApiWriteSchema.parse(await request.json());

    await editSupportContact(id, input);

    return NextResponse.json("Mois de support mis à jour avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
