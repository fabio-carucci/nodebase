import { NonRetriableError } from "inngest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { createNodeReporter } from "./node-reporter";

vi.mock("server-only", () => ({}));

const upsert = vi.fn();
// A rejected promise returned from vi.fn is reported by Vitest as an error.
let upsertError: Error | undefined;
vi.mock("@/lib/database", () => ({
  default: {
    nodeExecution: {
      upsert: (args: unknown) => {
        upsert(args);
        return upsertError ? Promise.reject(upsertError) : Promise.resolve();
      },
    },
  },
}));

const channel = (({ userId }: { userId: string }) => ({
  status: `user:${userId}:openai-execution/status`,
})) as never;

const make = () => {
  const publish = vi.fn();
  const report = createNodeReporter({
    executionId: "e1",
    nodeId: "n1",
    nodeType: "OPENAI",
    userId: "u1",
    channel,
    publish,
  });
  return { publish, report };
};

describe("createNodeReporter", () => {
  beforeEach(() => {
    upsert.mockReset();
    upsertError = undefined;
  });

  it("loading publishes on the user's channel and records the input", async () => {
    const { publish, report } = make();
    await report.loading({ todo: 1 });

    expect(publish).toHaveBeenCalledWith("user:u1:openai-execution/status", {
      nodeId: "n1",
      status: "loading",
    });
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { executionId_nodeId: { executionId: "e1", nodeId: "n1" } },
        create: expect.objectContaining({
          status: "RUNNING",
          input: { todo: 1 },
        }),
      }),
    );
  });

  it("success records the output", async () => {
    const { report } = make();
    await report.success({ out: { text: "hi" } });

    expect(upsert.mock.calls[0][0].update).toMatchObject({
      status: "SUCCESS",
      output: { out: { text: "hi" } },
    });
  });

  it("error publishes the message and records it", async () => {
    const { publish, report } = make();
    await report.error(new Error("boom"));

    expect(publish).toHaveBeenCalledWith("user:u1:openai-execution/status", {
      nodeId: "n1",
      status: "error",
      error: "boom",
    });
    expect(upsert.mock.calls[0][0].update).toMatchObject({
      status: "FAILED",
      error: "boom",
    });
  });

  it("fail reports and returns a non-retriable error to throw", async () => {
    const { report } = make();
    const error = await report.fail("OpenAI Node: select a credential");

    expect(error).toBeInstanceOf(NonRetriableError);
    expect(error.message).toBe("OpenAI Node: select a credential");
    expect(upsert.mock.calls[0][0].update).toMatchObject({ status: "FAILED" });
  });

  it("reports a failure once even when the outer catch reports it again", async () => {
    const { publish, report } = make();
    const failure = await report.fail(
      "HTTP Request Node: No endpoint configured",
    );
    await report.error(failure);

    expect(publish).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it("stops retrying when the run was deleted mid-run", async () => {
    upsertError = new Prisma.PrismaClientKnownRequestError("fk", {
      code: "P2003",
      clientVersion: "test",
    });
    const { report } = make();
    await expect(report.loading({})).rejects.toBeInstanceOf(NonRetriableError);
  });
});
