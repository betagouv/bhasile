import { NextRequest, NextResponse } from "next/server";

import { addFaqItem } from "@/app/api/faq/faq.service";
import { faqApiWriteSchema } from "@/schemas/api/faq.schema";
import { cockpitAdminRoute } from "@/utils-server/cockpit-route.server.util";

export const POST = cockpitAdminRoute(async (request: NextRequest) => {
  await addFaqItem(faqApiWriteSchema.parse(await request.json()));
  return NextResponse.json("Question créée avec succès", { status: 201 });
});
