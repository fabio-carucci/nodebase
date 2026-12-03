# Nodebase

Workflow automation in the style of n8n: a trigger (manual, Google Form or Stripe) starts a chain of nodes (HTTP request, OpenAI, Anthropic, Gemini) drawn on a canvas, and each node lights up while the workflow runs. Visitors can try it as a guest; accounts are Free or Pro (Polar sandbox), and users bring their own AI keys.

A Lab project by [Fabio Carucci](https://www.fabio-carucci.com/en).

## Run it locally

You need Node 22 or later (production runs on 24), a PostgreSQL database ([Neon](https://neon.tech) works) and a [Polar](https://polar.sh) sandbox organization.

1. `npm install`
2. Create `.env` with the variables below.
3. `npx prisma generate`
4. `npx prisma migrate dev`, with `DATABASE_URL` pointing at Neon's direct host (without `-pooler`).
5. `npm run dev:all`: Next.js on port 3000, the Inngest Dev Server on port 8288 and ngrok.

Workflows only run while the Inngest Dev Server is up. ngrok is needed only to receive Google Form and Stripe webhooks; `npm run dev` and `npm run inngest:dev` start the other two on their own.

The other commands are listed in [AGENTS.md](AGENTS.md#commands).

## Environment variables

| Variable                                   | Required | Used for                                                                      |
| ------------------------------------------ | -------- | ----------------------------------------------------------------------------- |
| `DATABASE_URL`                             | yes      | PostgreSQL connection string                                                  |
| `BETTER_AUTH_SECRET`                       | yes      | Signs sessions; generate one with `openssl rand -base64 32`                   |
| `BETTER_AUTH_URL`                          | yes      | The app's own URL, e.g. `http://localhost:3000`                               |
| `NEXT_PUBLIC_APP_URL`                      | yes      | The same URL, for the browser and the webhook URLs shown in the editor        |
| `ENCRYPTION_KEY`                           | yes      | Encrypts credentials and webhook secrets: 32 bytes, `openssl rand -base64 32` |
| `POLAR_ACCESS_TOKEN`                       | yes      | Polar sandbox token for checkout and the billing portal                       |
| `POLAR_SUCCESS_URL`                        | yes      | Where Polar sends the user after checkout                                     |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | no       | GitHub sign-in; set both or neither                                           |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no       | Google sign-in; set both or neither                                           |
| `NGROK_URL`                                | no       | The reserved ngrok domain used by `dev:all`                                   |
| `SENTRY_AUTH_TOKEN`                        | no       | Uploads source maps to Sentry during a production build                       |
| `EXECUTIONS_DISABLED`                      | no       | `true` refuses every new run                                                  |
| `AUTH_RATE_LIMIT`                          | no       | `on` enables the sign-in and guest rate limits outside production             |

Nodebase never reads AI provider keys from the environment: users add their own as credentials.

## Add a node

A node lives in its own folder under `src/features/executions/components/` (actions) or `src/features/triggers/components/` (triggers), with `node.tsx`, `dialog.tsx`, `executor.ts` and `actions.ts`. Adding one also means:

- a `NodeType` value in `prisma/schema.prisma` and its migration;
- a realtime channel in `src/inngest/channels/`, made with `createNodeStatusChannel`;
- an entry in `src/features/executions/lib/executor-registry.ts`, `src/config/node-components.ts` and `src/components/node-selector.tsx`.

The executor reports its status through `report` and calls the outside world through `safeFetch`; [AGENTS.md](AGENTS.md) has the rules that keep runs and user data safe.
