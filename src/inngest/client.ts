import { Inngest } from "inngest";

// Inngest 4 defaults to cloud mode and rejects local runs without a signing
// key; `next dev` must talk to the local Dev Server instead.
export const inngest = new Inngest({
  id: "nodebase",
  isDev: process.env.NODE_ENV === "development",
});
