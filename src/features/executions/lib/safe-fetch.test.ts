import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSafeFetch,
  isBlockedAddressError,
  isTimeoutError,
} from "./safe-fetch";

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
let moved: Server;
let movedPort: number;

beforeAll(async () => {
  ok = createServer((req, res) => {
    if (req.url === "/drip") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.write("first bytes");
      return;
    }
    if (req.url === "/odd-status") {
      res.writeHead(600);
      return res.end();
    }
    if (req.method !== "POST") return res.end("ok");
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      res.setHeader("content-type", req.headers["content-type"] ?? "");
      res.setHeader("x-received-length", req.headers["content-length"] ?? "");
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
  // A POST that answers 308, like an http → https or trailing-slash redirect.
  moved = createServer((_, res) => {
    res.writeHead(308, { location: `http://127.0.0.1:${okPort}/` });
    res.end();
  });
  movedPort = await listen(moved, "127.0.0.1");
});

afterAll(() => {
  for (const server of [ok, v6, redirect, moved]) server?.close();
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

  it("follows a 308 with the same body and a Content-Length", async () => {
    const open = createSafeFetch(() => false);
    const body = JSON.stringify({ hello: "world" });
    const response = await open(`http://127.0.0.1:${movedPort}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("x-received-length")).toBe(
      String(Buffer.byteLength(body)),
    );
    expect(await response.json()).toEqual({ hello: "world" });
  });

  it("names a status code the Fetch API cannot represent", async () => {
    const open = createSafeFetch(() => false);
    await expect(open(`http://127.0.0.1:${okPort}/odd-status`)).rejects.toThrow(
      "The server answered with HTTP status 600, which is not supported",
    );
  });

  it("times out a body that never finishes", async () => {
    const open = createSafeFetch(() => false, { timeoutMs: 300 });
    const response = await open(`http://127.0.0.1:${okPort}/drip`);
    const error = await response.text().catch((e: unknown) => e);
    expect(isTimeoutError(error)).toBe(true);
  });
});
