import { NonRetriableError } from "inngest";

// AI SDK errors carry `isRetryable`: a wrong key or a rejected request fails
// the same way on every attempt, so Inngest should not retry it for minutes.
export const toNonRetriableIfFinal = (error: unknown) =>
  error instanceof Error &&
  "isRetryable" in error &&
  error.isRetryable === false
    ? new NonRetriableError(error.message, { cause: error })
    : error;
