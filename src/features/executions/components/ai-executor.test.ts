import { NonRetriableError } from "inngest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NodeExecutorParams } from "../types";
import { anthropicExecutor } from "./anthropic/executor";

vi.mock("server-only", () => ({}));

const createAnthropic = vi.fn();
vi.mock("@ai-sdk/anthropic", () => ({
  createAnthropic: (options: unknown) => createAnthropic(options),
}));

const generateText = vi.fn();
vi.mock("ai", () => ({
  generateText: (args: unknown) => generateText(args),
}));

const getCredentialValue = vi.fn();
vi.mock("@/features/credentials/server/get-credential-value", () => ({
  getCredentialValue: (args: unknown) => getCredentialValue(args),
}));

const run = (data: Record<string, unknown>) => {
  const publish = vi.fn();
  const step = {
    ai: {
      wrap: (_id: string, fn: (input: unknown) => unknown, input: unknown) =>
        fn(input),
    },
  };
  const params = {
    data: { variableName: "out", userPrompt: "Hello", ...data },
    nodeId: "n1",
    userId: "u1",
    context: {},
    step,
    publish,
  } as unknown as NodeExecutorParams;

  return { publish, result: anthropicExecutor(params) };
};

describe("AI executor credentials", () => {
  beforeEach(() => {
    createAnthropic.mockReset();
    createAnthropic.mockReturnValue(() => ({}));
    getCredentialValue.mockReset();
    generateText.mockReset();
    generateText.mockResolvedValue({ text: "summary" });
    delete process.env.ANTHROPIC_API_KEY;
  });

  it("fails before creating the provider without a credential", async () => {
    const { publish, result } = run({});

    await expect(result).rejects.toThrow(/credential/i);
    expect(createAnthropic).not.toHaveBeenCalled();
    expect(publish.mock.calls.at(-1)?.[1]).toMatchObject({ status: "error" });
  });

  it("uses only the user's key", async () => {
    getCredentialValue.mockResolvedValue("sk-user");

    const { result } = run({ credentialId: "c1" });

    await expect(result).resolves.toMatchObject({ out: { text: "summary" } });
    expect(getCredentialValue).toHaveBeenCalledWith({
      credentialId: "c1",
      userId: "u1",
      type: "ANTHROPIC",
    });
    expect(createAnthropic).toHaveBeenCalledWith({ apiKey: "sk-user" });
  });

  it("does not read the environment", async () => {
    process.env.ANTHROPIC_API_KEY = "sk-env";

    const { result } = run({});

    await expect(result).rejects.toThrow(/credential/i);
    expect(createAnthropic).not.toHaveBeenCalled();
  });

  it("does not retry a provider error that cannot succeed", async () => {
    getCredentialValue.mockResolvedValue("sk-wrong");
    generateText.mockRejectedValue(
      Object.assign(new Error("Invalid API key"), { isRetryable: false }),
    );

    const { result } = run({ credentialId: "c1" });

    await expect(result).rejects.toBeInstanceOf(NonRetriableError);
  });

  it("lets Inngest retry a transient provider error", async () => {
    getCredentialValue.mockResolvedValue("sk-user");
    generateText.mockRejectedValue(
      Object.assign(new Error("Overloaded"), { isRetryable: true }),
    );

    const { result } = run({ credentialId: "c1" });

    await expect(result).rejects.not.toBeInstanceOf(NonRetriableError);
  });
});
