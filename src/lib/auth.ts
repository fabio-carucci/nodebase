import { checkout, polar, portal } from "@polar-sh/better-auth";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { anonymous } from "better-auth/plugins";
import {
  isFreshAccount,
  moveGuestData,
} from "@/features/auth/server/move-guest-data";
import { createSampleWorkflows } from "@/features/workflows/server/sample-workflows";
import prisma from "@/lib/database";
import { polarClient } from "./polar";

// A provider without credentials is left out: registered, it would redirect to
// GitHub or Google with an undefined client id instead of failing with a toast.
const socialProviders = {
  ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    ? {
        github: {
          clientId: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
        },
      }
    : {}),
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {}),
};

export const auth = betterAuth({
  // Cascades remove workflows, credentials, runs and sessions; the Polar
  // plugin deletes the customer.
  user: { deleteUser: { enabled: true } },
  rateLimit: {
    enabled:
      process.env.NODE_ENV === "production" ||
      process.env.AUTH_RATE_LIMIT === "on",
    // Memory storage is per instance: on Vercel each function would count
    // on its own.
    storage: "database",
    customRules: {
      "/sign-in/anonymous": { window: 3600, max: 10 },
    },
  },
  // The client IP comes from x-forwarded-for, which Vercel sets itself to a
  // single address, overwriting what the client sent. Better Auth ignores a
  // header listing several addresses, and then every client shares one
  // bucket: behind a proxy that appends to the header, set trustedProxies.
  advanced: { ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          try {
            await createSampleWorkflows(user.id);
          } catch (error) {
            // Samples are a convenience: a failure must not block sign-up.
            console.error("Could not create sample workflows", error);
          }
        },
      },
    },
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  socialProviders,
  plugins: [
    anonymous({
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        if (!isFreshAccount(newUser.user.createdAt)) return;

        await moveGuestData({
          from: anonymousUser.user.id,
          to: newUser.user.id,
          guestCreatedAt: anonymousUser.user.createdAt,
        });
      },
    }),
    polar({
      client: polarClient,
      createCustomerOnSignUp: true,
      use: [
        checkout({
          products: [
            {
              productId: "cd29439c-41bf-4d5d-8b3c-0f4a1c29859f",
              slug: "Nodebase-Pro",
            },
          ],
          successUrl: process.env.POLAR_SUCCESS_URL,
          authenticatedUsersOnly: true,
        }),
        portal(),
      ],
    }),
  ],
});
