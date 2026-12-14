import { ReactElement } from "react";

import { readLinkedFaqDocuments } from "@/utils-server/ressources.server.util";

import { FaqDocumentManager } from "./_components/FaqDocumentManager";

export default async function CockpitAdminFaqDocuments(): Promise<ReactElement> {
  const faqDocuments = await readLinkedFaqDocuments();

  return <FaqDocumentManager faqDocuments={faqDocuments} />;
}
