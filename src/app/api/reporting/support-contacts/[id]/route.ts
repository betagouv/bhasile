import { NextRequest, NextResponse } from "next/server";

import {
  editSupportContact,
  supportContactNotFound,
} from "@/app/api/reporting/reporting.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { parseId } from "@/app/utils/string.util";
import { assertCockpitAdminAccess } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { supportContactApiWriteSchema } from "@/schemas/api/reporting.schema";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertCockpitAdminAccess(await getSessionUser());
    const id = parseId((await params).id);
    if (id === null) {
      throw supportContactNotFound();
    }
    const input = supportContactApiWriteSchema.parse(await request.json());

    await editSupportContact(id, input);

    return NextResponse.json("Mois de support mis à jour avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
