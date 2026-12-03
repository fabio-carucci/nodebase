-- CreateEnum
CREATE TYPE "ExecutionTrigger" AS ENUM ('MANUAL', 'WEBHOOK');

-- AlterTable
ALTER TABLE "execution" ADD COLUMN     "trigger" "ExecutionTrigger" NOT NULL DEFAULT 'MANUAL';

-- AlterTable
ALTER TABLE "workflow" ADD COLUMN     "isSample" BOOLEAN NOT NULL DEFAULT false;
