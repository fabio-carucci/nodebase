import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import {
  cleanupInactiveGuests,
  executeWorkflow,
  failUnstartedRuns,
  markCancelledExecution,
} from "@/inngest/functions";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    executeWorkflow,
    markCancelledExecution,
    cleanupInactiveGuests,
    failUnstartedRuns,
  ],
});
