import z from "zod";
import { PAGINATION } from "@/config/constants";
import prisma from "@/lib/database";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const workflowSummary = { select: { id: true, name: true } } as const;

export const executionsRouter = createTRPCRouter({
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(({ input, ctx }) => {
      return prisma.execution.findUniqueOrThrow({
        where: {
          id: input.id,
          workflow: { userId: ctx.auth.user.id },
        },
        include: {
          workflow: workflowSummary,
          nodes: { orderBy: { startedAt: "asc" } },
        },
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
      }),
    )
    .query(async ({ input, ctx }) => {
      const { page, pageSize } = input;
      const where = { workflow: { userId: ctx.auth.user.id } };

      const [items, totalCount] = await Promise.all([
        prisma.execution.findMany({
          skip: (page - 1) * pageSize,
          take: pageSize,
          where,
          include: { workflow: workflowSummary },
          orderBy: { startedAt: "desc" },
        }),
        prisma.execution.count({ where }),
      ]);

      const totalPages = Math.ceil(totalCount / pageSize);

      return {
        items,
        page,
        pageSize,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      };
    }),
});
