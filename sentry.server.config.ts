// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://5309ac835461a6a84afe13d4f5b3fe70@o4509701383847936.ingest.de.sentry.io/4510217865134160",

  // Local runs (dev server, smoke tests) would otherwise fill the free-plan
  // quota and send alert emails.
  enabled: process.env.NODE_ENV === "production",

  integrations: [
    // Add the Vercel AI SDK integration to sentry.server.config.ts
    // Prompts and responses carry user data: the privacy page promises they
    // never reach Sentry.
    Sentry.vercelAIIntegration({
      recordInputs: false,
      recordOutputs: false,
    }),
    // send console.log, console.warn, and console.error calls as logs to Sentry
    Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
  ],

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,
});
