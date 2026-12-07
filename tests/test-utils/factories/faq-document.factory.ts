import {
  FaqDocumentApiRead,
  FaqDocumentApiWrite,
} from "@/schemas/api/faq-document.schema";

export const createFaqDocumentValues = (
  overrides: Partial<FaqDocumentApiWrite> = {}
): FaqDocumentApiWrite => ({
  block: "Modèles",
  tab: "Actes administratifs",
  section: "Structures autorisées",
  label: "Arrêté d’autorisation",
  url: null,
  fileUpload: { key: "arrete.odt", originalName: "arrete.odt", fileSize: 1024 },
  ...overrides,
});

export const createFaqDocumentApiRead = (
  overrides: Partial<FaqDocumentApiRead> = {}
): FaqDocumentApiRead => ({
  id: 1,
  ...createFaqDocumentValues(),
  fileUpload: { key: "arrete.odt", originalName: "arrete.odt", fileSize: 1024 },
  ...overrides,
});
