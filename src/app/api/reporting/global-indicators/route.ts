import { NextRequest, NextResponse } from "next/server";

import { saveGlobalIndicators } from "@/app/api/reporting/reporting.service";
import { globalIndicatorsApiWriteSchema } from "@/schemas/api/reporting.schema";
import { cockpitAdminRoute } from "@/utils-server/cockpit-route.server.util";

export const PUT = cockpitAdminRoute(async (request: NextRequest) => {
  await saveGlobalIndicators(
    globalIndicatorsApiWriteSchema.parse(await request.json())
  );
  return NextResponse.json("Indicateurs globaux mis à jour avec succès");
});
