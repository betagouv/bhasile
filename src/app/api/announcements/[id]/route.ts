import { NextRequest, NextResponse } from "next/server";

import {
  editAnnouncement,
  removeAnnouncement,
} from "@/app/api/announcements/announcement.service";
import { announcementNotFound } from "@/app/api/announcements/announcement.util";
import { announcementApiWriteSchema } from "@/schemas/api/announcement.schema";
import {
  cockpitAdminRoute,
  IdRouteContext,
  parseIdParam,
} from "@/utils-server/cockpit-route.server.util";

export const PUT = cockpitAdminRoute(
  async (request: NextRequest, { params }: IdRouteContext) => {
    const id = await parseIdParam(params, announcementNotFound);
    await editAnnouncement(
      id,
      announcementApiWriteSchema.parse(await request.json())
    );
    return NextResponse.json("Annonce mise à jour avec succès");
  }
);

export const DELETE = cockpitAdminRoute(
  async (_request: NextRequest, { params }: IdRouteContext) => {
    await removeAnnouncement(await parseIdParam(params, announcementNotFound));
    return NextResponse.json("Annonce supprimée avec succès");
  }
);
