import { NextRequest, NextResponse } from "next/server";

import { renameFaqCategory } from "@/app/api/faq/faq.service";
import { faqCategoryApiUpdateSchema } from "@/schemas/api/faq.schema";
import { cockpitAdminRoute } from "@/utils-server/cockpit-route.server.util";

export const PUT = cockpitAdminRoute(async (request: NextRequest) => {
  await renameFaqCategory(
    faqCategoryApiUpdateSchema.parse(await request.json())
  );
  return NextResponse.json("Catégorie renommée avec succès");
});
