import { NonRetriableError } from "inngest";
import { Prisma } from "@/generated/prisma/client";

// Deleting an account cascades to its workflows and runs while Inngest may
// still be running one: its next write hits a missing row (P2025) or a missing
// parent (P2003). Retrying cannot bring the rows back.
const GONE = new Set(["P2003", "P2025"]);

export const stopIfRunGone = (error: unknown): never => {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    GONE.has(error.code)
  ) {
    throw new NonRetriableError("The run's records were deleted", {
      cause: error,
    });
  }
  throw error;
};
