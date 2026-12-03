-- AlterTable
ALTER TABLE "execution" ADD COLUMN     "inngestRunId" TEXT;

-- CreateIndex
CREATE INDEX "execution_inngestRunId_idx" ON "execution"("inngestRunId");
