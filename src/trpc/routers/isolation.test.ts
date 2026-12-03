import { TRPCError } from "@trpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession: async () => ({
        user: { id: "u1", isAnonymous: false },
        session: { id: "s1" },
      }),
    },
  },
}));
const startExecution = vi.fn();
vi.mock("@/features/executions/server/start-execution", () => ({
  startExecution: (...args: unknown[]) => startExecution(...args),
}));
vi.mock("@/features/plans/server/get-plan", () => ({
  getPlan: async () => "PRO",
}));

type Row = Record<string, unknown>;
type Table = "workflow" | "credential" | "execution" | "node" | "connection";

// Only another user's data: whatever the caller reaches, it should not be here.
const seed = (): Record<Table, Row[]> => ({
  workflow: [
    { id: "w2", userId: "u2", name: "Theirs", webhookSecret: null },
    { id: "w1", userId: "u1", name: "Mine", webhookSecret: null },
  ],
  credential: [
    { id: "c2", userId: "u2", name: "Their key", type: "OPENAI", value: "x" },
  ],
  execution: [{ id: "e2", userId: "u2", workflowId: "w2", status: "SUCCESS" }],
  node: [{ id: "n2", workflowId: "w2", type: "MANUAL_TRIGGER", data: {} }],
  connection: [],
});
let db = seed();

const RELATIONS: Record<string, { table: Table; key: string }> = {
  workflow: { table: "workflow", key: "workflowId" },
};

const matches = (row: Row, where: Row = {}): boolean =>
  Object.entries(where).every(([key, expected]) => {
    const relation = RELATIONS[key];
    if (relation && expected && typeof expected === "object") {
      const related = db[relation.table].find(
        (r) => r.id === row[relation.key],
      );
      return !!related && matches(related, expected as Row);
    }
    if (expected && typeof expected === "object" && !Array.isArray(expected)) {
      const op = expected as Row;
      if ("contains" in op) {
        return String(row[key] ?? "")
          .toLowerCase()
          .includes(String(op.contains).toLowerCase());
      }
      if ("in" in op) return (op.in as unknown[]).includes(row[key]);
      return true;
    }
    return row[key] === expected;
  });

const notFound = () =>
  Object.assign(new Error("No record was found"), { code: "P2025" });

const model = (table: Table) => {
  const find = ({ where }: { where?: Row } = {}) =>
    db[table].find((r) => matches(r, where)) ?? null;
  const findOrThrow = (args: { where?: Row }) => {
    const row = find(args);
    if (!row) throw notFound();
    return row;
  };
  return {
    findUnique: async (args: { where?: Row }) => find(args),
    findFirst: async (args: { where?: Row }) => find(args),
    findUniqueOrThrow: async (args: { where?: Row }) => findOrThrow(args),
    findFirstOrThrow: async (args: { where?: Row }) => findOrThrow(args),
    findMany: async ({ where }: { where?: Row } = {}) =>
      db[table].filter((r) => matches(r, where)),
    count: async ({ where }: { where?: Row } = {}) =>
      db[table].filter((r) => matches(r, where)).length,
    update: async ({ where, data }: { where?: Row; data: Row }) =>
      Object.assign(findOrThrow({ where }), data),
    updateMany: async ({ where, data }: { where?: Row; data: Row }) => {
      const rows = db[table].filter((r) => matches(r, where));
      for (const row of rows) Object.assign(row, data);
      return { count: rows.length };
    },
    delete: async ({ where }: { where?: Row }) => {
      const row = findOrThrow({ where });
      db[table] = db[table].filter((r) => r !== row);
      return row;
    },
    deleteMany: async ({ where }: { where?: Row } = {}) => {
      const before = db[table].length;
      db[table] = db[table].filter((r) => !matches(r, where));
      return { count: before - db[table].length };
    },
    create: async ({ data }: { data: Row }) => {
      db[table].push(data);
      return data;
    },
    createMany: async ({ data }: { data: Row[] }) => {
      db[table].push(...data);
      return { count: data.length };
    },
  };
};

const fake = {
  workflow: model("workflow"),
  credential: model("credential"),
  execution: model("execution"),
  node: model("node"),
  connection: model("connection"),
  $transaction: async (arg: unknown): Promise<unknown> =>
    typeof arg === "function" ? arg(fake) : Promise.all(arg as unknown[]),
  $executeRaw: async () => 0,
  $queryRaw: async () => [{ locked: true }],
};
vi.mock("@/lib/database", () => ({ default: fake }));

process.env.ENCRYPTION_KEY = Buffer.alloc(32, 1).toString("base64");

const { appRouter } = await import("./_app");
const caller = appRouter.createCaller({});
const snapshot = () => JSON.stringify(db);

describe("routers only reach the caller's data", () => {
  beforeEach(() => {
    db = seed();
    startExecution.mockReset();
  });

  const refusals: [string, () => Promise<unknown>][] = [
    ["workflows.getOne", () => caller.workflows.getOne({ id: "w2" })],
    [
      "workflows.update",
      () => caller.workflows.update({ id: "w2", nodes: [], edges: [] }),
    ],
    [
      "workflows.updateName",
      () => caller.workflows.updateName({ id: "w2", name: "Mine now" }),
    ],
    ["workflows.remove", () => caller.workflows.remove({ id: "w2" })],
    ["workflows.execute", () => caller.workflows.execute({ id: "w2" })],
    [
      "workflows.webhookSecret",
      () => caller.workflows.webhookSecret({ id: "w2", rotate: true }),
    ],
    [
      "workflows.webhookSecret (first read)",
      () => caller.workflows.webhookSecret({ id: "w2" }),
    ],
    ["credentials.getOne", () => caller.credentials.getOne({ id: "c2" })],
    [
      "credentials.update",
      () =>
        caller.credentials.update({
          id: "c2",
          name: "Mine now",
          type: "OPENAI",
          value: "sk-new",
        }),
    ],
    ["credentials.remove", () => caller.credentials.remove({ id: "c2" })],
    ["executions.getOne", () => caller.executions.getOne({ id: "e2" })],
  ];

  it.each(refusals)("%s refuses another user's record", async (_, call) => {
    const before = snapshot();
    const error = await call().catch((e: unknown) => e);
    // The refusal must come from the ownership filter, not from anything else
    // that happens to throw first.
    expect(error).toBeInstanceOf(TRPCError);
    expect((error as TRPCError).message).toBe("No record was found");
    expect(snapshot()).toBe(before);
    expect(startExecution).not.toHaveBeenCalled();
  });

  it("a node on my workflow cannot point at another user's credential", async () => {
    await caller.workflows.update({
      id: "w1",
      nodes: [
        {
          id: "n1",
          type: "OPENAI",
          position: { x: 0, y: 0 },
          data: { credentialId: "c2" },
        },
      ],
      edges: [],
    });
    const node = db.node.find((n) => n.id === "n1");
    expect(node?.credentialId).toBeNull();
  });

  it("lists contain none of another user's records", async () => {
    const lists = await Promise.all([
      caller.workflows.getMany({}),
      caller.credentials.getMany({}),
      caller.executions.getMany({}),
    ]);
    for (const list of lists) {
      expect(list.items.filter((item) => item.userId === "u2")).toEqual([]);
    }
    expect(await caller.credentials.getByType({ type: "OPENAI" })).toEqual([]);
  });
});
