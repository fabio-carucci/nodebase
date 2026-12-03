import type { Edge, Node } from "@xyflow/react";
import { generateSlug } from "random-word-slugs";
import z from "zod";
import { PAGINATION } from "@/config/constants";
import { startExecution } from "@/features/executions/server/start-execution";
import { getPlan } from "@/features/plans/server/get-plan";
import { assertCanCreateWorkflow } from "@/features/plans/server/usage";
import {
  LOCKED_TRANSACTION,
  lockUser,
} from "@/features/plans/server/user-lock";
import { generateWebhookSecret } from "@/features/triggers/server/webhook-secret";
import { NodeType } from "@/generated/prisma/enums";
import prisma from "@/lib/database";
import { decrypt, encrypt } from "@/lib/encryption";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const workflowsRouter = createTRPCRouter({
  execute: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const workflow = await prisma.workflow.findUniqueOrThrow({
        omit: { webhookSecret: true },
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
      });

      await startExecution(ctx.auth.user, {
        via: "manual",
        workflowId: input.id,
      });

      return workflow;
    }),
  create: protectedProcedure.mutation(async ({ ctx }) => {
    const user = ctx.auth.user;
    const plan = await getPlan(user);

    // Locked so parallel creates cannot all pass the same count.
    return prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id, "wait");
      await assertCanCreateWorkflow(user, tx, plan);

      return tx.workflow.create({
        omit: { webhookSecret: true },
        data: {
          name: generateSlug(3),
          userId: ctx.auth.user.id,
          nodes: {
            create: {
              type: NodeType.INITIAL,
              position: {
                x: 0,
                y: 0,
              },
              name: NodeType.INITIAL,
            },
          },
        },
      });
    }, LOCKED_TRANSACTION);
  }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ input, ctx }) => {
      return prisma.workflow.delete({
        omit: { webhookSecret: true },
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
      });
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        nodes: z.array(
          z.object({
            id: z.string(),
            type: z.string().nullish(),
            position: z.object({ x: z.number(), y: z.number() }),
            data: z.record(z.string(), z.any()).optional(),
          }),
        ),
        edges: z.array(
          z.object({
            source: z.string(),
            target: z.string(),
            sourceHandle: z.string().nullish(),
            targetHandle: z.string().nullish(),
          }),
        ),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, nodes, edges } = input;
      const workflow = await prisma.workflow.findUniqueOrThrow({
        omit: { webhookSecret: true },
        where: {
          id,
          userId: ctx.auth.user.id,
        },
      });

      // Transaction to ensure consistency
      return await prisma.$transaction(async (tx) => {
        // Delete existing nodes and connections (cascade deletes connections)
        await tx.node.deleteMany({
          where: {
            workflowId: id,
          },
        });

        // Only the user's own credentials go in the column: a deleted id would
        // fail the foreign key and the save, another user's would be linked.
        const ownCredentialIds = new Set(
          (
            await tx.credential.findMany({
              where: { userId: ctx.auth.user.id },
              select: { id: true },
            })
          ).map((credential) => credential.id),
        );

        // Create nodes
        await tx.node.createMany({
          data: nodes.map((node) => {
            const credentialId = node.data?.credentialId;

            return {
              id: node.id,
              workflowId: id,
              name: node.type || "uknown",
              type: node.type as NodeType,
              position: node.position,
              data: node.data || {},
              credentialId:
                typeof credentialId === "string" &&
                ownCredentialIds.has(credentialId)
                  ? credentialId
                  : null,
            };
          }),
        });

        // Create connections
        await tx.connection.createMany({
          data: edges.map((edge) => ({
            workflowId: id,
            fromNodeId: edge.source,
            toNodeId: edge.target,
            fromOutput: edge.sourceHandle || "main",
            toInput: edge.targetHandle || "main",
          })),
        });

        // Update workflow's updateAt timestamp
        await tx.workflow.update({
          where: { id },
          data: { updatedAt: new Date() },
        });

        return workflow;
      });
    }),
  /** The secret the Google Form script sends; created on first use. */
  webhookSecret: protectedProcedure
    .input(z.object({ id: z.string(), rotate: z.boolean().optional() }))
    .mutation(async ({ input, ctx }) => {
      const where = { id: input.id, userId: ctx.auth.user.id };
      const fresh = encrypt(generateWebhookSecret());

      if (input.rotate) {
        await prisma.workflow.update({
          where,
          data: { webhookSecret: fresh },
          select: { id: true },
        });
      } else {
        // Only fills an empty slot: two dialogs opening at once must not
        // each install a different secret.
        await prisma.workflow.updateMany({
          where: { ...where, webhookSecret: null },
          data: { webhookSecret: fresh },
        });
      }

      const { webhookSecret } = await prisma.workflow.findUniqueOrThrow({
        where,
        select: { webhookSecret: true },
      });
      return { secret: decrypt(webhookSecret as string) };
    }),
  updateName: protectedProcedure
    .input(z.object({ id: z.string(), name: z.string().min(1) }))
    .mutation(({ input, ctx }) => {
      return prisma.workflow.update({
        omit: { webhookSecret: true },
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
        data: {
          name: input.name,
        },
      });
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const workflow = await prisma.workflow.findUniqueOrThrow({
        omit: { webhookSecret: true },
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
        include: {
          nodes: true,
          connections: true,
        },
      });

      // Transform server nodes to react-flow compatible nodes
      const nodes: Node[] = workflow.nodes.map((node) => ({
        id: node.id,
        type: node.type,
        position: node.position as { x: number; y: number },
        data: (node.data as Record<string, unknown>) || {},
      }));

      // Transform server nodes to react-flow compatible nodes
      const edges: Edge[] = workflow.connections.map((connection) => ({
        id: connection.id,
        source: connection.fromNodeId,
        target: connection.toNodeId,
        sourceHandle: connection.fromOutput,
        targetHandle: connection.toInput,
      }));

      return {
        id: workflow.id,
        name: workflow.name,
        nodes,
        edges,
      };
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
        prisma.workflow.findMany({
          omit: { webhookSecret: true },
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
        prisma.workflow.count({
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
});
