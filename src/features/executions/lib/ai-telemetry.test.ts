import { OpenTelemetry } from "@ai-sdk/otel";
import {
  BasicTracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import { generateText, registerTelemetry } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { aiTelemetry } from "./ai-telemetry";

describe("aiTelemetry", () => {
  it("emits spans without the prompt or the model output", async () => {
    const exporter = new InMemorySpanExporter();
    const provider = new BasicTracerProvider({
      spanProcessors: [new SimpleSpanProcessor(exporter)],
    });
    registerTelemetry(
      new OpenTelemetry({ tracer: provider.getTracer("test") }),
    );

    await generateText({
      model: new MockLanguageModelV4({
        doGenerate: async () => ({
          content: [{ type: "text", text: "SECRET-OUTPUT" }],
          finishReason: { unified: "stop", raw: undefined },
          usage: {
            inputTokens: {
              total: 1,
              noCache: 1,
              cacheRead: undefined,
              cacheWrite: undefined,
            },
            outputTokens: { total: 1, text: 1, reasoning: undefined },
          },
          warnings: [],
        }),
      }),
      instructions: "SECRET-INSTRUCTIONS",
      prompt: "SECRET-PROMPT",
      telemetry: aiTelemetry("anthropic-node"),
    });

    const spans = exporter.getFinishedSpans();
    const recorded = JSON.stringify(spans.map((span) => span.attributes));

    expect(spans.length).toBeGreaterThan(0);
    expect(recorded).toContain("anthropic-node");
    expect(recorded).not.toContain("SECRET");
  });
});
