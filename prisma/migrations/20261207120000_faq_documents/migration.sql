-- AlterTable
ALTER TABLE "FileUpload" ADD COLUMN     "faqDocumentId" INTEGER;

-- CreateTable
CREATE TABLE "FaqDocument" (
    "id" SERIAL NOT NULL,
    "block" TEXT NOT NULL,
    "tab" TEXT NOT NULL,
    "section" TEXT,
    "label" TEXT NOT NULL,
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FaqDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FileUpload_faqDocumentId_key" ON "FileUpload"("faqDocumentId");

-- AddForeignKey
ALTER TABLE "FileUpload" ADD CONSTRAINT "FileUpload_faqDocumentId_fkey" FOREIGN KEY ("faqDocumentId") REFERENCES "FaqDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

