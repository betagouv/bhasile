import { createFaqDocumentApiRead } from "tests/test-utils/factories/faq-document.factory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readS3File } from "@/lib/minio";
import {
  readFilesBlocks,
  readSuggestions,
} from "@/utils-server/ressources.server.util";

const mockGetFaqDocuments = vi.fn();

vi.mock("@/lib/minio", () => ({
  readS3File: vi.fn(),
}));

vi.mock("@/app/api/faq/documents/faq-document.service", () => ({
  getFaqDocuments: () => mockGetFaqDocuments(),
}));

vi.mock("@/app/api/files/file.service", () => ({
  getDownloadLink: (_bucketName: string, key: string) =>
    Promise.resolve(`https://s3/${key}`),
}));

describe("ressources server util", () => {
  describe("readFilesBlocks", () => {
    it("signe le lien d'un fichier et garde tel quel un lien externe", async () => {
      mockGetFaqDocuments.mockResolvedValue([
        createFaqDocumentApiRead(),
        createFaqDocumentApiRead({
          id: 2,
          label: "Webinaire",
          url: "https://webinaire.gouv.fr",
          fileUpload: null,
        }),
      ]);

      const [block] = await readFilesBlocks();

      expect(block.tabs[0].sections[0].links.map(({ href }) => href)).toEqual([
        "https://s3/arrete.odt",
        "https://webinaire.gouv.fr",
      ]);
    });

    it("écarte un document sans fichier ni lien", async () => {
      mockGetFaqDocuments.mockResolvedValue([
        createFaqDocumentApiRead({ url: null, fileUpload: null }),
      ]);

      expect(await readFilesBlocks()).toEqual([]);
    });
  });

  describe("readSuggestions", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("lit une suggestion par ligne préfixée d'un tiret", async () => {
      vi.mocked(readS3File).mockResolvedValue("- huda cada\nignorée\n- cpom\n");

      expect(await readSuggestions()).toEqual(["huda cada", "cpom"]);
    });

    it("renvoie une liste vide quand le fichier de suggestions est absent", async () => {
      vi.mocked(readS3File).mockRejectedValue(new Error("absent"));

      expect(await readSuggestions()).toEqual([]);
    });
  });
});
