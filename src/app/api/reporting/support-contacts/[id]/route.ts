import { NextRequest, NextResponse } from "next/server";

import { editSupportContact } from "@/app/api/reporting/reporting.service";
import { supportContactNotFound } from "@/app/api/reporting/reporting.util";
import { supportContactApiWriteSchema } from "@/schemas/api/reporting.schema";
import {
  cockpitAdminRoute,
  IdRouteContext,
  parseIdParam,
} from "@/utils-server/cockpit-route.server.util";

export const PUT = cockpitAdminRoute(
  async (request: NextRequest, { params }: IdRouteContext) => {
    const id = await parseIdParam(params, supportContactNotFound);
    await editSupportContact(
      id,
      supportContactApiWriteSchema.parse(await request.json())
    );
    return NextResponse.json("Mois de support mis à jour avec succès");
  }
);
