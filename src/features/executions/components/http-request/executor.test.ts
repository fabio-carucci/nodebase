import { NonRetriableError } from "inngest";
import { describe, expect, it } from "vitest";
import { httpRequestExecutor } from "./executor";

const run = async (endpoint: string) => {
  const failures: string[] = [];
  const report = {
    loading: async () => {},
    success: async () => {},
    error: async () => {},
    fail: async (message: string) => {
      failures.push(message);
      return new NonRetriableError(message);
    },
  };
  const step = { run: (_: string, fn: () => unknown) => fn() };
  const error = await httpRequestExecutor({
    data: { variableName: "res", endpoint, method: "GET" },
    nodeId: "n1",
    userId: "u1",
    context: {},
    step,
    report,
  } as never).catch((e: unknown) => e);
  return { error, failures };
};

describe("httpRequestExecutor", () => {
  it("refuses the cloud metadata address", async () => {
    const { error, failures } = await run(
      "http://169.254.169.254/latest/meta-data",
    );
    expect(error).toBeInstanceOf(NonRetriableError);
    expect(failures).toEqual([
      "HTTP Request Node: requests to private or local addresses are not allowed",
    ]);
  });

  it("refuses other protocols", async () => {
    const { error, failures } = await run("ftp://example.com/file");
    expect(error).toBeInstanceOf(NonRetriableError);
    expect(failures).toEqual([
      "HTTP Request Node: only http and https URLs are allowed",
    ]);
  });
});
