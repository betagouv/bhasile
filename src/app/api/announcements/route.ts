import { NextRequest, NextResponse } from "next/server";

import { addAnnouncement } from "@/app/api/announcements/announcement.service";
import { announcementApiWriteSchema } from "@/schemas/api/announcement.schema";
import { cockpitAdminRoute } from "@/utils-server/cockpit-route.server.util";

export const POST = cockpitAdminRoute(async (request: NextRequest) => {
  await addAnnouncement(announcementApiWriteSchema.parse(await request.json()));
  return NextResponse.json("Annonce créée avec succès", { status: 201 });
});
