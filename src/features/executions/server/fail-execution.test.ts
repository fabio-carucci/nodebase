import { describe, expect, it, vi } from "vitest";
import { failExecution } from "./fail-execution";

vi.mock("server-only", () => ({}));

const updateMany = vi.fn();
vi.mock("@/lib/database", () => ({
  default: { execution: { updateMany: (args: unknown) => updateMany(args) } },
}));

describe("failExecution", () => {
  it("stores the error and its stack with secrets masked", async () => {
    const error = new Error(
      "Request failed: GET https://api.test/x?api_key=SECRET123",
    );
    error.stack =
      "Error: Request failed: GET https://api.test/x?api_key=SECRET123\n    at fetch";

    await failExecution("evt-1", error);

    const { where, data } = updateMany.mock.calls[0][0];
    expect(where).toEqual({ inngestEventId: "evt-1" });
    expect(data.status).toBe("FAILED");
    expect(JSON.stringify(data)).not.toContain("SECRET123");
    expect(data.error).toContain("api_key=[redacted]");
  });
});
