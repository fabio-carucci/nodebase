import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { NonRetriableError } from "inngest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Local test servers are on loopback, which the real safeFetch refuses.
vi.mock("@/features/executions/lib/safe-fetch", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@/features/executions/lib/safe-fetch")
    >();
  return {
    ...actual,
    safeFetch: actual.createSafeFetch(() => false, { timeoutMs: 300 }),
  };
});

const { httpRequestExecutor } = await import("./executor");

let server: Server;
let port: number;
beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === "/huge") {
      res.writeHead(200, { "content-type": "text/plain" });
      return res.end(Buffer.alloc(6 * 1024 * 1024, "a"));
    }
    res.writeHead(200, { "content-type": "text/plain" });
    res.write("first bytes");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => server.close());

const run = async (path: string) => {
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
  const error = await httpRequestExecutor({
    data: {
      variableName: "res",
      endpoint: `http://127.0.0.1:${port}${path}`,
      method: "GET",
    },
    nodeId: "n1",
    userId: "u1",
    context: {},
    step: { run: (_: string, fn: () => unknown) => fn() },
    report,
  } as never).catch((e: unknown) => e);
  return { error, failures };
};

describe("httpRequestExecutor limits", () => {
  it("refuses a response body over 5 MB", async () => {
    const { error, failures } = await run("/huge");
    expect(error).toBeInstanceOf(NonRetriableError);
    expect(failures).toEqual([
      "HTTP Request Node: the response is larger than 5 MB",
    ]);
  });

  it("times out a body that keeps dripping", async () => {
    const { error, failures } = await run("/drip");
    expect(error).toBeInstanceOf(NonRetriableError);
    expect(failures).toEqual([
      "HTTP Request Node: the request timed out after 15 seconds",
    ]);
  });
});
