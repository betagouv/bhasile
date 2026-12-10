import { FaqApiType } from "@/schemas/api/faq.schema";
import { FaqDocumentApiRead } from "@/schemas/api/faq-document.schema";

export type Block = FilesBlock | FaqBlock;

export type FilesBlock = BlockBase & {
  type: "fichiers";
  tabs: FilesTab[];
};

export type FaqBlock = BlockBase & {
  type: "faq";
  tabs: FaqTab[];
};

export type FilesTab = {
  id: string;
  title: string;
  sections: Section[];
};

export type FaqTab = {
  id: string;
  title: string;
  items: FaqApiType[];
};

export type Section = {
  id: string;
  title: string | null;
  links: Link[];
};

export type Link = {
  label: string;
  href: string;
  file: FileMetadata | null;
  searchText: string;
};

export type FileMetadata = {
  extension: string;
  bytes: number;
};

type BlockBase = {
  id: string;
  title: string;
  icon: string;
};

export type LinkedFaqDocument = FaqDocumentApiRead & { href: string };
