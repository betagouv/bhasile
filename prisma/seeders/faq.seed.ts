import { fakerFR as faker } from "@faker-js/faker";

import { Faq, Prisma } from "@/generated/prisma/client";

import { createFakeFileUpload } from "./file-upload.seed";

const createFakeFaqItem = (category: string): Omit<Faq, "id"> => {
  const createdAt = faker.date.past();
  const question =
    faker.helpers.maybe(() => faker.lorem.sentences(2), { probability: 0.5 }) ??
    faker.lorem.sentence();

  return {
    question,
    contentMarkdown: `**${faker.lorem.sentence()}**\n\n${faker.lorem.paragraphs(2, "\n\n")}\n\n- ${faker.lorem.sentence()}\n- ${faker.lorem.sentence()}`,
    category,
    createdAt,
    updatedAt: faker.date.between({ from: createdAt, to: new Date() }),
  };
};

export const getFakeFaqItems = () => {
  return Array.from({ length: 10 }, () =>
    createFakeFaqItem(
      faker.helpers.arrayElement(["Section 1", "Section 2", "Section 3"])
    )
  );
};

export const getFakeFaqDocuments = (): Prisma.FaqDocumentCreateInput[] =>
  Array.from({ length: 12 }, () => {
    const isExternalLink = faker.datatype.boolean({ probability: 0.2 });

    return {
      block: faker.helpers.arrayElement(["Modèles", "Ressources"]),
      tab: faker.helpers.arrayElement([
        "Actes administratifs",
        "Documents financiers",
        "Campagne de tarification",
      ]),
      section: faker.helpers.arrayElement([
        null,
        "Structures autorisées",
        "Structures subventionnées",
      ]),
      label: faker.lorem.words({ min: 2, max: 4 }),
      url: isExternalLink ? faker.internet.url() : null,
      fileUpload: isExternalLink
        ? undefined
        : { create: createFakeFileUpload() },
    };
  });
