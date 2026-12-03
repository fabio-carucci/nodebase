import { TRPCError } from "@trpc/server";
import z from "zod";
import { PAGINATION } from "@/config/constants";
import { getPlan } from "@/features/plans/server/get-plan";
import { assertCanCreateCredential } from "@/features/plans/server/usage";
import {
  LOCKED_TRANSACTION,
  lockUser,
} from "@/features/plans/server/user-lock";
import { CredentialType } from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import { encrypt } from "@/lib/encryption";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const credentialsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1, "Name is required"),
        type: z.enum(CredentialType),
        value: z.string().min(1, "Value is required"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { name, type, value } = input;

      const user = ctx.auth.user;
      const plan = await getPlan(user);

      // Locked so parallel creates cannot all pass the same count.
      return prisma.$transaction(async (tx) => {
        await lockUser(tx, user.id, "wait");
        await assertCanCreateCredential(user, tx, plan);

        return tx.credential.create({
          data: {
            name,
            userId: ctx.auth.user.id,
            type,
            value: encrypt(value),
          },
          omit: { value: true },
        });
      }, LOCKED_TRANSACTION);
    }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input, ctx }) => {
      return prisma.credential.delete({
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
        omit: { value: true },
      });
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1, "Name is required"),
        type: z.enum(CredentialType),
        value: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, name, type, value } = input;

      if (!value) {
        const current = await prisma.credential.findUniqueOrThrow({
          where: { id, userId: ctx.auth.user.id },
          select: { type: true },
        });

        // The stored key belongs to the old provider and would be sent to the
        // new one.
        if (current.type !== type) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Enter the new provider's API key when changing the type",
          });
        }
      }

      return prisma.credential.update({
        where: {
          id,
          userId: ctx.auth.user.id,
        },
        data: {
          name,
          type,
          ...(value ? { value: encrypt(value) } : {}),
        },
        omit: { value: true },
      });
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      return prisma.credential.findUniqueOrThrow({
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
        omit: { value: true },
      });
    }),
  getMany: protectedProcedure
    .input(
      z.object({
        page: z.number().min(1).default(PAGINATION.DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(PAGINATION.MIN_PAGE_SIZE)
          .max(PAGINATION.MAX_PAGE_SIZE)
          .default(PAGINATION.DEFAULT_PAGE_SIZE),
        search: z.string().default(""),
      }),
    )
    .query(async ({ input, ctx }) => {
      const { page, pageSize, search } = input;

      const [items, totalCount] = await Promise.all([
        prisma.credential.findMany({
          omit: { value: true },
          skip: (page - 1) * pageSize,
          take: pageSize,
          where: {
            userId: ctx.auth.user.id,
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
          orderBy: {
            updatedAt: "desc",
          },
        }),
        prisma.credential.count({
          where: {
            userId: ctx.auth.user.id,
            name: {
              contains: search,
              mode: "insensitive",
            },
          },
        }),
      ]);

      const totalPages = Math.ceil(totalCount / pageSize);
      const hasNextPage = page < totalPages;
      const hasPreviousPage = page > 1;

      return {
        items,
        page,
        pageSize,
        totalCount,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      };
    }),
  getByType: protectedProcedure
    .input(z.object({ type: z.enum(CredentialType) }))
    .query(async ({ input, ctx }) => {
      const { type } = input;

      return prisma.credential.findMany({
        where: {
          userId: ctx.auth.user.id,
          type,
        },
        omit: { value: true },
        orderBy: {
          updatedAt: "desc",
        },
      });
    }),
});
