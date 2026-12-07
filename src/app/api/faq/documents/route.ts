import { NextRequest, NextResponse } from "next/server";

import { addFaqDocument } from "@/app/api/faq/documents/faq-document.service";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { assertCockpitAdminAccess } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";
import { faqDocumentApiWriteSchema } from "@/schemas/api/faq-document.schema";

export async function POST(request: NextRequest) {
  try {
    assertCockpitAdminAccess(await getSessionUser());
    const input = faqDocumentApiWriteSchema.parse(await request.json());

    await addFaqDocument(input);

    return NextResponse.json("Document créé avec succès", { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
