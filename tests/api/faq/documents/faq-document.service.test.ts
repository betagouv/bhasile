import {
  createFaqDocumentApiRead,
  createFaqDocumentValues,
} from "tests/test-utils/factories/faq-document.factory";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addFaqDocument,
  removeFaqDocument,
} from "@/app/api/faq/documents/faq-document.service";

const mockFindFaqDocument = vi.fn();
const mockFindFaqDocuments = vi.fn();
const mockFindUnattachedFileUpload = vi.fn();
const mockCreateFaqDocument = vi.fn();
const mockDeleteFaqDocument = vi.fn();
const mockDeleteFile = vi.fn();

vi.mock("@/app/api/faq/documents/faq-document.repository", () => ({
  findFaqDocument: (...args: unknown[]) => mockFindFaqDocument(...args),
  findFaqDocuments: () => mockFindFaqDocuments(),
  createFaqDocument: (...args: unknown[]) => mockCreateFaqDocument(...args),
  deleteFaqDocument: (...args: unknown[]) => mockDeleteFaqDocument(...args),
}));

vi.mock("@/app/api/files/file.repository", () => ({
  findUnattachedFileUpload: (...args: unknown[]) =>
    mockFindUnattachedFileUpload(...args),
}));

vi.mock("@/app/api/files/file.service", () => ({
  deleteFile: (...args: unknown[]) => mockDeleteFile(...args),
}));

const linkValues = createFaqDocumentValues({
  url: "https://webinaire.gouv.fr",
  fileUpload: null,
});

describe("faq-document.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindUnattachedFileUpload.mockResolvedValue({ id: 1 });
    mockFindFaqDocuments.mockResolvedValue([]);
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
    mockFindUnattachedFileUpload.mockResolvedValue(null);

    await expect(
      addFaqDocument(createFaqDocumentValues())
    ).rejects.toMatchObject({ status: 422 });
    expect(mockCreateFaqDocument).not.toHaveBeenCalled();
  });

  it("crée un lien externe sans chercher de fichier", async () => {
    await addFaqDocument(linkValues);

    expect(mockFindUnattachedFileUpload).not.toHaveBeenCalled();
    expect(mockCreateFaqDocument).toHaveBeenCalledWith(linkValues);
  });

  it("range le document sous les bloc, onglet et section existants saisis autrement", async () => {
    mockFindFaqDocuments.mockResolvedValue([createFaqDocumentApiRead()]);

    await addFaqDocument(
      createFaqDocumentValues({
        block: "modeles",
        tab: "Actes Administratifs",
        section: "Structures autorisées.",
      })
    );

    expect(mockCreateFaqDocument).toHaveBeenCalledWith(
      createFaqDocumentValues()
    );
  });

  it("supprime le fichier S3 après le document", async () => {
    await removeFaqDocument(3);

    expect(mockDeleteFaqDocument).toHaveBeenCalledWith(3);
    expect(mockDeleteFile.mock.calls[0][1]).toBe("arrete.odt");
    expect(mockDeleteFaqDocument.mock.invocationCallOrder[0]).toBeLessThan(
      mockDeleteFile.mock.invocationCallOrder[0]
    );
  });
});
