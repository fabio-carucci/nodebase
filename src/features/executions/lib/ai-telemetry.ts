// Spans keep the node and the timings for Sentry; prompts and outputs carry
// user data and stay out.
export const aiTelemetry = (functionId: string) => ({
  functionId,
  recordInputs: false,
  recordOutputs: false,
});
