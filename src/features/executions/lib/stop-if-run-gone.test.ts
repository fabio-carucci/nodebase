import { NonRetriableError } from "inngest";
import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { stopIfRunGone } from "./stop-if-run-gone";

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError("boom", {
    code,
    clientVersion: "test",
  });

describe("stopIfRunGone", () => {
  it.each(["P2003", "P2025"])(
    "stops retries when a row is gone (%s)",
    (code) => {
      expect(() => stopIfRunGone(prismaError(code))).toThrow(NonRetriableError);
    },
  );

  it("rethrows any other error unchanged", () => {
    const timeout = prismaError("P1008");
    expect(() => stopIfRunGone(timeout)).toThrow(timeout);
    const plain = new Error("network");
    expect(() => stopIfRunGone(plain)).toThrow(plain);
  });
});
