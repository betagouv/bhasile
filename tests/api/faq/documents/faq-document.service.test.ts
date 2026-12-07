import { createFaqDocumentValues } from "tests/test-utils/factories/faq-document.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addFaqDocument,
  removeFaqDocument,
} from "@/app/api/faq/documents/faq-document.service";

const mockFindFaqDocument = vi.fn();
const mockFindUnattachedFile = vi.fn();
const mockCreateFaqDocument = vi.fn();
const mockDeleteFaqDocument = vi.fn();
const mockRemoveStoredFile = vi.fn();

vi.mock("@/app/api/faq/documents/faq-document.repository", () => ({
  findFaqDocument: (...args: unknown[]) => mockFindFaqDocument(...args),
  findUnattachedFile: (...args: unknown[]) => mockFindUnattachedFile(...args),
  createFaqDocument: (...args: unknown[]) => mockCreateFaqDocument(...args),
  deleteFaqDocument: (...args: unknown[]) => mockDeleteFaqDocument(...args),
}));

vi.mock("@/app/api/files/file.service", () => ({
  removeStoredFile: (...args: unknown[]) => mockRemoveStoredFile(...args),
}));

const linkValues = createFaqDocumentValues({
  url: "https://webinaire.gouv.fr",
  fileUpload: null,
});

describe("faq-document.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindUnattachedFile.mockResolvedValue({ id: 1 });
    mockFindFaqDocument.mockResolvedValue({
      fileUpload: { key: "arrete.odt" },
    });
  });

  it("rejette la suppression d'un document introuvable", async () => {
    mockFindFaqDocument.mockResolvedValue(null);

    await expect(removeFaqDocument(3)).rejects.toMatchObject({
      message: "Document introuvable",
      status: 404,
    });
    expect(mockDeleteFaqDocument).not.toHaveBeenCalled();
  });

  it("refuse de rattacher un fichier déjà rattaché ailleurs", async () => {
    mockFindUnattachedFile.mockResolvedValue(null);

    await expect(
      addFaqDocument(createFaqDocumentValues())
    ).rejects.toMatchObject({ status: 422 });
    expect(mockCreateFaqDocument).not.toHaveBeenCalled();
  });

  it("crée un lien externe sans chercher de fichier", async () => {
    await addFaqDocument(linkValues);

    expect(mockFindUnattachedFile).not.toHaveBeenCalled();
    expect(mockCreateFaqDocument).toHaveBeenCalledWith(linkValues);
  });

  it("supprime le fichier avec le document", async () => {
    await removeFaqDocument(3);

    expect(mockRemoveStoredFile).toHaveBeenCalledWith("arrete.odt");
    expect(mockDeleteFaqDocument).toHaveBeenCalledWith(3);
  });
});
