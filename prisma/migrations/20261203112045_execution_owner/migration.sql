-- DropForeignKey
ALTER TABLE "execution" DROP CONSTRAINT "execution_workflowId_fkey";

-- AlterTable: add the owner, fill it from each run's workflow, then require it
ALTER TABLE "execution" ADD COLUMN "userId" TEXT,
ALTER COLUMN "workflowId" DROP NOT NULL;

UPDATE "execution" e SET "userId" = w."userId" FROM "workflow" w WHERE w."id" = e."workflowId";

ALTER TABLE "execution" ALTER COLUMN "userId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "execution_userId_startedAt_idx" ON "execution"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "execution_startedAt_idx" ON "execution"("startedAt");

-- AddForeignKey
ALTER TABLE "execution" ADD CONSTRAINT "execution_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "workflow"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execution" ADD CONSTRAINT "execution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
