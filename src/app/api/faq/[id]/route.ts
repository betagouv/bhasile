import { NextRequest, NextResponse } from "next/server";

import { editFaqItem, removeFaqItem } from "@/app/api/faq/faq.service";
import { faqItemNotFound } from "@/app/api/faq/faq.util";
import { faqApiWriteSchema } from "@/schemas/api/faq.schema";
import {
  cockpitAdminRoute,
  IdRouteContext,
  parseIdParam,
} from "@/utils-server/cockpit-route.server.util";

export const PUT = cockpitAdminRoute(
  async (request: NextRequest, { params }: IdRouteContext) => {
    const id = await parseIdParam(params, faqItemNotFound);
    await editFaqItem(id, faqApiWriteSchema.parse(await request.json()));
    return NextResponse.json("Question mise à jour avec succès");
  }
);

export const DELETE = cockpitAdminRoute(
  async (_request: NextRequest, { params }: IdRouteContext) => {
    await removeFaqItem(await parseIdParam(params, faqItemNotFound));
    return NextResponse.json("Question supprimée avec succès");
  }
);
