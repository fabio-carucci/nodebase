import { describe, expect, it } from "vitest";
import { capJson } from "./json-cap";

describe("capJson", () => {
  it("keeps small values as they are", () => {
    expect(capJson({ a: 1, b: ["x"] })).toEqual({ a: 1, b: ["x"] });
  });

  it("replaces values over the limit with a marker", () => {
    expect(capJson("x".repeat(40_960))).toEqual({
      truncated: true,
      bytes: 40_962,
    });
  });

  it("drops values that are not JSON", () => {
    expect(capJson(undefined)).toBeNull();
  });
});
