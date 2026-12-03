import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSafeFetch, isBlockedAddressError } from "./safe-fetch";

const listen = (server: Server, host: string) =>
  new Promise<number>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, host, () =>
      resolve((server.address() as AddressInfo).port),
    );
  });

let ok: Server;
let okPort: number;
let v6: Server | undefined;
let v6Port = 0;
let redirect: Server;
let redirectPort: number;

beforeAll(async () => {
  ok = createServer((req, res) => {
    if (req.method !== "POST") return res.end("ok");
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      res.setHeader("content-type", req.headers["content-type"] ?? "");
      res.end(body);
    });
  });
  okPort = await listen(ok, "127.0.0.1");
  try {
    const server = createServer((_, res) => res.end("v6"));
    v6Port = await listen(server, "::1");
    v6 = server;
  } catch {
    v6 = undefined;
  }
  redirect = createServer((_, res) => {
    res.writeHead(302, { location: `http://[::1]:${v6Port}/` });
    res.end();
  });
  redirectPort = await listen(redirect, "127.0.0.1");
});

afterAll(() => {
  for (const server of [ok, v6, redirect]) server?.close();
});

describe("createSafeFetch", () => {
  const safeFetch = createSafeFetch();

  it.each([
    ["an IP literal", () => `http://127.0.0.1:${okPort}/`],
    ["a name that resolves to loopback", () => `http://localhost:${okPort}/`],
    ["a decimal IP", () => `http://2130706433:${okPort}/`],
  ])("refuses %s", async (_, url) => {
    const error = await safeFetch(url()).catch((e: unknown) => e);
    expect(isBlockedAddressError(error)).toBe(true);
  });

  it("refuses a redirect to a blocked address", async (ctx) => {
    if (!v6) ctx.skip("IPv6 loopback is not available on this machine");
    const onlyV6Loopback = createSafeFetch((ip) => ip === "::1");
    const error = await onlyV6Loopback(
      `http://127.0.0.1:${redirectPort}/`,
    ).catch((e: unknown) => e);
    expect(isBlockedAddressError(error)).toBe(true);
  });

  it("reaches an address the check allows", async () => {
    const open = createSafeFetch(() => false);
    const response = await open(`http://127.0.0.1:${okPort}/`);
    expect(await response.text()).toBe("ok");
  });

  it("forwards the method, headers and body", async () => {
    const open = createSafeFetch(() => false);
    const response = await open(`http://127.0.0.1:${okPort}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ café: "☕" }),
    });
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual({ café: "☕" });
  });
});
