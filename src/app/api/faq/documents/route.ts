import { NextRequest, NextResponse } from "next/server";

import { addFaqDocument } from "@/app/api/faq/documents/faq-document.service";
import { faqDocumentApiWriteSchema } from "@/schemas/api/faq-document.schema";
import { cockpitAdminRoute } from "@/utils-server/cockpit-route.server.util";

export const POST = cockpitAdminRoute(async (request: NextRequest) => {
  await addFaqDocument(faqDocumentApiWriteSchema.parse(await request.json()));
  return NextResponse.json("Document créé avec succès", { status: 201 });
});
