import { describe, expect, it } from "vitest";
import { capJson } from "./json-cap";
import { redactSecrets } from "./redact-secrets";

describe("redactSecrets", () => {
  it("masks fields named like secrets, at any depth", () => {
    expect(
      redactSecrets({
        headers: { Authorization: "Bearer abc.def", "x-api-key": "k1" },
        user: { password: "hunter2", name: "Ada" },
        clientSecret: "s",
      }),
    ).toEqual({
      headers: { Authorization: "[redacted]", "x-api-key": "[redacted]" },
      user: { password: "[redacted]", name: "Ada" },
      clientSecret: "[redacted]",
    });
  });

  it("masks key-shaped strings, bearer tokens, query secrets and url credentials", () => {
    expect(
      redactSecrets(
        "call https://u:p@api.test/x?id=1&token=abc123&key=zz with Bearer eyJ.x.y and sk-ant-REALKEY1234567890",
      ),
    ).toBe(
      "call https://[redacted]@api.test/x?id=1&token=[redacted]&key=[redacted] with Bearer [redacted] and [redacted]",
    );
  });

  it("leaves ordinary data alone", () => {
    const value = { todo: { id: 1, title: "delectus aut autem", tokens: 12 } };
    expect(redactSecrets(value)).toEqual(value);
  });

  it("is applied to every stored value", () => {
    expect(capJson({ apiKey: "sk-live-abcdefghijklmnop" })).toEqual({
      apiKey: "[redacted]",
    });
  });

  it("masks Stripe-style keys", () => {
    expect(
      redactSecrets(
        "keys sk_live_51Habc123DEF456ghi rk_test_9xyzABCDEF12 whsec_abcDEF1234567890",
      ),
    ).toBe("keys [redacted] [redacted] [redacted]");
  });
});
