import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { isIP, type LookupFunction } from "node:net";
import { Agent, buildConnector, fetch as undiciFetch } from "undici";
import { isBlockedAddress } from "./blocked-address";

export class BlockedAddressError extends Error {
  constructor(address: string) {
    super(`Blocked address: ${address}`);
    this.name = "BlockedAddressError";
  }
}

export const HTTP_TIMEOUT_MS = 15_000;

const inCauseChain = (error: unknown, test: (e: Error) => boolean) => {
  for (let e = error; e instanceof Error; e = e.cause) {
    if (test(e)) return true;
  }
  return false;
};

/** fetch wraps connection errors, so the blocked address sits in the cause chain. */
export const isBlockedAddressError = (error: unknown) =>
  inCauseChain(error, (e) => e instanceof BlockedAddressError);

export const isTimeoutError = (error: unknown) =>
  inCauseChain(error, (e) => e.name === "TimeoutError");

/**
 * A fetch that never connects to a blocked address. The check runs on every
 * connection, so redirects and names that resolve to a private address are
 * caught too, not only the URL as typed.
 */
export const createSafeFetch = (
  isBlocked: (ip: string) => boolean = isBlockedAddress,
  { timeoutMs = HTTP_TIMEOUT_MS }: { timeoutMs?: number } = {},
): typeof fetch => {
  const lookup: LookupFunction = (hostname, options, callback) => {
    dnsLookup(hostname, options, (error, address, family) => {
      if (error) return callback(error, address, family);
      const addresses = Array.isArray(address)
        ? (address as LookupAddress[]).map((entry) => entry.address)
        : [address];
      const blocked = addresses.find(isBlocked);
      if (blocked) {
        return callback(new BlockedAddressError(blocked), address, family);
      }
      callback(null, address, family);
    });
  };
  const connect = buildConnector({ lookup });
  const dispatcher = new Agent({
    // An IP literal never goes through lookup.
    connect: (options, callback) => {
      const host = options.hostname.replace(/^\[|\]$/g, "");
      if (isIP(host) && isBlocked(host)) {
        return callback(new BlockedAddressError(host), null);
      }
      return connect(options, callback);
    },
  });

  // undici's own fetch: the global one is replaced by Next.js on the server
  // and does not honour `dispatcher`. Requests and responses are converted
  // because ky only accepts the global Response class.
  return async (input, init) => {
    const request = new Request(input, init);
    const response = await undiciFetch(request.url, {
      method: request.method,
      headers: request.headers,
      // Buffered, not streamed: a stream has no length and cannot be sent
      // again, so 307/308 redirects would fail and Content-Length be missing.
      body: request.body ? await request.arrayBuffer() : undefined,
      redirect: request.redirect,
      // Covers reading the body too: a server that sends headers and then
      // drips bytes would otherwise hold the run until the function dies.
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]),
      dispatcher,
    });
    // The global Response accepts only 200–599; undici passes any 3 digits.
    if (response.status < 200 || response.status > 599) {
      await response.body?.cancel();
      throw new Error(
        `The server answered with HTTP status ${response.status}, which is not supported`,
      );
    }
    return new Response(response.body as BodyInit | null, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers as HeadersInit,
    });
  };
};

export const safeFetch = createSafeFetch();
