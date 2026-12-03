# AGENTS.md

Working rules for anyone changing this repository, human or AI agent. Keep this file short and current: when a convention or command changes, update it in the same PR.

## Project

Nodebase is a workflow automation app in the style of n8n: a trigger (manual, Google Form, Stripe) starts a chain of nodes (HTTP request, OpenAI, Anthropic, Gemini) drawn on a canvas, and each node lights up live while the workflow runs. It started from Code With Antonio's course and is being finished and extended as a Lab project for fabio-carucci.com. Visitors can try it as a guest; accounts are Free or Pro (Polar sandbox) with daily limits. Users bring their own AI keys, stored encrypted as credentials, and every run is recorded in Executions, node by node.

## Commands

| Command                  | Does                                                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm install`            | Installs dependencies                                                                                                                                                    |
| `npx prisma generate`    | Generates the Prisma client into `src/generated/prisma` (not committed)                                                                                                  |
| `npx prisma migrate dev` | Applies migrations; run it with `DATABASE_URL` pointing at Neon's direct host (without `-pooler`): through the pooler a failed run can leave Prisma's advisory lock held |
| `npm run dev:all`        | Runs Next.js, the Inngest Dev Server and ngrok together (mprocs)                                                                                                         |
| `npm run dev`            | Runs Next.js only, on port 3000                                                                                                                                          |
| `npm run inngest:dev`    | Runs the Inngest Dev Server on port 8288                                                                                                                                 |
| `npm run lint`           | Biome lint and format check                                                                                                                                              |
| `npm run format`         | Biome formatting                                                                                                                                                         |
| `npm run build`          | Production build, including the TypeScript check                                                                                                                         |
| `npm test`               | Vitest unit tests                                                                                                                                                        |

Workflows only run with the Inngest Dev Server up. ngrok is needed only to receive Google Form and Stripe webhooks locally.

## Stack

| Concern          | Choice                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| App              | Next.js 16 App Router, React 19, TypeScript strict                                                                                                |
| API              | tRPC 11 with TanStack Query and superjson                                                                                                         |
| Database         | PostgreSQL on Neon, Prisma 7 with the `pg` adapter                                                                                                |
| Auth and billing | Better Auth (email and password, GitHub, Google) with the Polar plugin, Polar in sandbox                                                          |
| Workflow runs    | Inngest 4: one function executes the nodes in topological order and publishes each node's status over Inngest realtime                            |
| AI               | AI SDK 7 with the OpenAI, Anthropic and Google providers                                                                                          |
| Editor           | React Flow (`@xyflow/react`), Jotai for editor state                                                                                              |
| UI               | shadcn/ui in `src/components/ui`, Tailwind v4, lucide icons, next-themes (system, light, dark), Mozilla Headline and Mozilla Text via `next/font` |
| Outbound HTTP    | ky over undici (`safeFetch`), 15-second timeout                                                                                                   |
| Monitoring       | Sentry, only when `NODE_ENV` is `production` (Vercel production and previews, a local `next start`)                                               |
| Lint and format  | Biome                                                                                                                                             |

Next.js 16 differs from what models remember: before using a Next.js API, read its page in the docs bundled with the installed version, `node_modules/next/dist/docs/`.

## Folders

```
prisma/            # schema and migrations
src/
  app/             # (public) landing and privacy, (auth) and (dashboard) route groups; api/ for auth, trpc, inngest, webhooks
  features/<name>/ # components/, hooks/, server/ (tRPC router, prefetch, params loader), params.ts
  inngest/         # client, the execute-workflow function, realtime channels and tokens
  trpc/            # init (procedures), app router, client and server helpers
  config/          # node type to component map, pagination constants
  components/      # shared pieces; ui/ is generated by shadcn and excluded from Biome
  lib/             # auth, database, polar, utils
```

- Every tRPC query and mutation filters by `ctx.auth.user.id`; `protectedProcedure` requires a session.
- Plan limits live only in `src/features/plans/limits.ts` and are enforced on the server (`assertCanCreateWorkflow`, `assertCanCreateCredential`). A run starts only through `startExecution`, which checks the limits and records the run in one transaction holding the user's lock (`lockUser`: manual runs refuse at once while it is held, webhook runs and creates wait up to 5 seconds); webhooks go through `startWebhookRun`, whose response body never says why a run was refused (the status code still does: 404, 403, 429). `EXECUTIONS_DISABLED=true` pauses every new run.
- Pages prefetch on the server and render through `HydrateClient` with Suspense and an error boundary; lists use `src/components/entity-components.tsx`.
- Every dashboard page sits in `PageContainer` (lists through `EntityContainer`), so lists, forms and details keep the same width and edges; public pages use `LandingContainer` (`src/features/landing`) with the same width and padding. Node dialogs use `max-h-[90vh] overflow-y-auto` so their actions stay on screen.
- Adding a node: follow the checklist in [README.md](README.md#add-a-node).
- Realtime channels are per user (`user:<id>:<node>`). Subscription tokens come only from `createNodeStatusToken`, which reads the session. Executors report through `report` (`createNodeReporter`), which publishes the status and records the node's `NodeExecution` row: `loading` and `success` only inside a step callback, because code outside steps runs again whenever Inngest resumes the function.
- AI executors get keys only through `getCredentialValue`, which checks the owner and the provider type, and only inside `step.ai.wrap`. They never read provider keys from the environment: the AI SDK providers fall back to `OPENAI_API_KEY` and friends when given no key, so a node without a credential must fail before a provider is created.
- Credential values are encrypted with `src/lib/encryption.ts` (`ENCRYPTION_KEY`, 32 bytes base64) and never returned to the client: credential queries omit `value`.
- The `execute-workflow` function records each run in `Execution`: created by `startExecution`, completed at the end, marked failed by `onFailure`, by `mark-cancelled-execution` when cancelled, or by `fail-unstarted-runs` when Inngest never started it within 15 minutes. Stored run data goes through `capJson`, which masks secrets and truncates values over 32 KB. Runs belong to their user (`Execution.userId`) and outlive their workflow, so deleting a workflow cannot reset the daily limits.
- Guests use Better Auth's `anonymous` plugin. Their data moves only into an account created from the guest session (`moveGuestData`), and a nightly function deletes guests inactive for 7 days.
- Colours come from the tokens in `src/app/globals.css`, light and dark, checked for WCAG AA contrast; only node status colours (`status-success`, `status-error`, `status-running`) are semantic. React Flow's own variables are mapped to the tokens there too.
- Webhooks are verified inside the `readPayload` passed to `startWebhookRun`: a Google Form request must carry the workflow's secret (`X-Nodebase-Secret`), a Stripe request a valid `Stripe-Signature` for the trigger's `STRIPE` credential. A failed check answers 401 before any plan check. A sender that redelivers (Stripe) passes an `eventKey`, so a repeated event answers 200 without a second run. Workflow queries returned to the client omit `webhookSecret`.
- Nodes reach the outside world only through `safeFetch`, which refuses private, loopback and link-local addresses on every connection, redirects included.
- Never import a value from a `"use client"` file into server code: on the server it is a client reference, not the value. Shared constants go in their own module, as `models.ts` does for the AI model lists.

## Comments

A comment earns its place only by stating what the code cannot: a non-obvious constraint, a value that looks arbitrary and is not, a shape that looks wrong and is deliberate. Say what would break if it were removed.

Never restate the code, narrate what a function obviously does, record what was tested, leave empty JSDoc tags, or leave commented-out code. Re-read each comment against the code it labels before committing.

## Documentation

- Concise, one home per fact: link instead of repeating.
- The README is a starter guide (what this is, how to run it, what to touch to change it), not a log.
- Update the affected doc in the same PR as the change. Verification notes belong in the PR body, never in docs.
- Specs, plans and roadmaps stay on the author's machine: `docs/superpowers/` is excluded from git locally and is never committed.

## Git and pull requests

- `main` is the default branch. Work on `<type>/<short-description>`, for example `feat/execution-history`, and open the PR into `main`.
- [Conventional Commits](https://www.conventionalcommits.org/): `<type>: <subject>` or `<type>(<scope>): <subject>`.
  - Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `build`, `ci`, `chore`.
  - Subject: imperative, lower case, no final period, at most 72 characters. Add a body only when the reason is not obvious from the subject.
- No AI attribution in commits or PRs: no assistant `Co-Authored-By` trailers, no "Generated with" lines. The repository owner is the author.
- One purpose per PR. Describe what a reviewer needs to decide; do not restate the diff.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
