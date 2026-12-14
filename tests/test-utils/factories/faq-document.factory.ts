import {
  FaqDocumentApiRead,
  FaqDocumentApiWrite,
} from "@/schemas/api/faq-document.schema";

const FILE_UPLOAD = {
  key: "arrete.odt",
  originalName: "arrete.odt",
  fileSize: 1024,
};

export const createFaqDocumentValues = (
  overrides: Partial<FaqDocumentApiWrite> = {}
): FaqDocumentApiWrite => ({
  block: "Modèles",
  tab: "Actes administratifs",
  section: "Structures autorisées",
  label: "Arrêté d’autorisation",
  url: null,
  fileUpload: FILE_UPLOAD,
  ...overrides,
});

export const createFaqDocumentApiRead = (
  overrides: Partial<FaqDocumentApiRead> = {}
): FaqDocumentApiRead => ({
  id: 1,
  ...createFaqDocumentValues(),
  fileUpload: FILE_UPLOAD,
  ...overrides,
});
