import { createFaqDocumentApiRead } from "tests/test-utils/factories/faq-document.factory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  readFilesBlocks,
  readLinkedFaqDocuments,
} from "@/utils-server/ressources.server.util";

const mockGetFaqDocuments = vi.fn();

vi.mock("@/app/api/faq/documents/faq-document.service", () => ({
  getFaqDocuments: () => mockGetFaqDocuments(),
}));

vi.mock("@/app/api/files/file.service", () => ({
  getDownloadLink: (_bucketName: string, key: string) =>
    Promise.resolve(`https://s3/${key}`),
}));

describe("ressources server util", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("readFilesBlocks", () => {
    it("renvoie une liste vide quand les documents sont illisibles", async () => {
      mockGetFaqDocuments.mockRejectedValue(new Error("base indisponible"));

      expect(await readFilesBlocks()).toEqual([]);
    });
  });

  describe("readLinkedFaqDocuments", () => {
    it("signe le lien d'un fichier et garde tel quel un lien externe", async () => {
      mockGetFaqDocuments.mockResolvedValue([
        createFaqDocumentApiRead(),
        createFaqDocumentApiRead({
          url: "https://webinaire.gouv.fr",
          fileUpload: null,
        }),
      ]);

      const faqDocuments = await readLinkedFaqDocuments();

      expect(faqDocuments.map(({ href }) => href)).toEqual([
        "https://s3/arrete.odt",
        "https://webinaire.gouv.fr",
      ]);
    });
  });
});
