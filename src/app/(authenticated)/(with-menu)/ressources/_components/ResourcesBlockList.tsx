import { connection } from "next/server";
import { ReactElement } from "react";

import { getFaqItems } from "@/app/api/faq/faq.service";
import { RESSOURCES_SEARCH_SUGGESTIONS } from "@/config/ressources.config";
import { FaqBlock } from "@/types/ressources.type";
import { groupByAlphabetical } from "@/utils/group.util";
import { readFilesBlocks } from "@/utils-server/ressources.server.util";

import { ResourcesContent } from "./ResourcesContent";

export const ResourcesBlockList = async (): Promise<ReactElement> => {
  await connection();
  const blocks = await readFilesBlocks();
  const { faqItems } = await getFaqItems();
  const validFaqItems = Array.isArray(faqItems) ? faqItems : [];

  const dynamicTabs = groupByAlphabetical(
    validFaqItems,
    (faqItem) => faqItem.category
  ).map(({ key: category, items }, categoryIndex) => ({
    id: `faq-tab-${categoryIndex}`,
    title: category,
    items,
  }));

  const faqBlock: FaqBlock = {
    type: "faq",
    id: "faq",
    title: "FAQ",
    icon: "fr-icon-question-answer-line",
    tabs: dynamicTabs,
  };

  return (
    <ResourcesContent
      blocks={blocks}
      suggestions={RESSOURCES_SEARCH_SUGGESTIONS}
      faqBlock={faqBlock}
      faqItems={validFaqItems}
      hasFaqTabs={dynamicTabs.length > 0}
    />
  );
};
