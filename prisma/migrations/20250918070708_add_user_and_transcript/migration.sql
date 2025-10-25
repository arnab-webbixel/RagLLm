-- DropForeignKey
ALTER TABLE "public"."Transcript" DROP CONSTRAINT "Transcript_userId_fkey";

-- AlterTable
ALTER TABLE "public"."Transcript" ALTER COLUMN "userId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "public"."Transcript" ADD CONSTRAINT "Transcript_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
