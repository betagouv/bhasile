import { NextRequest, NextResponse } from "next/server";

import { removeFaqDocument } from "@/app/api/faq/documents/faq-document.service";
import { faqDocumentNotFound } from "@/app/api/faq/faq.util";
import {
  cockpitAdminRoute,
  IdRouteContext,
  parseIdParam,
} from "@/utils-server/cockpit-route.server.util";

export const DELETE = cockpitAdminRoute(
  async (_request: NextRequest, { params }: IdRouteContext) => {
    await removeFaqDocument(await parseIdParam(params, faqDocumentNotFound));
    return NextResponse.json("Document supprimé avec succès");
  }
);
