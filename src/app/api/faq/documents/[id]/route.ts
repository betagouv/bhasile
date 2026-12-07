import { NextRequest, NextResponse } from "next/server";

import { removeFaqDocument } from "@/app/api/faq/documents/faq-document.service";
import { faqDocumentNotFound, parseFaqId } from "@/app/api/faq/faq.util";
import { apiErrorResponse } from "@/app/utils/api-error-response.util";
import { assertCockpitAdminAccess } from "@/lib/casl";
import { getSessionUser } from "@/lib/next-auth/session";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    assertCockpitAdminAccess(await getSessionUser());
    const id = await parseFaqId(params, faqDocumentNotFound);

    await removeFaqDocument(id);

    return NextResponse.json("Document supprimé avec succès", {
      status: 200,
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
