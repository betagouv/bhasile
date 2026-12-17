-- CreateEnum
CREATE TYPE "AnnouncementAudience" AS ENUM ('AGENTS', 'OPERATEURS', 'TOUS');

-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN     "audience" "AnnouncementAudience" NOT NULL DEFAULT 'AGENTS';
