-- DropForeignKey
ALTER TABLE "AiMessage" DROP CONSTRAINT "AiMessage_lessonId_fkey";

-- DropForeignKey
ALTER TABLE "AiMessage" DROP CONSTRAINT "AiMessage_userId_fkey";

-- DropTable
DROP TABLE "AiMessage";

