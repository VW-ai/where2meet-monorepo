import fc from "fast-check";
import { isIP } from "node:net";
import { describe, it, expect } from "vitest";
import { CLIENT_IP_HEADER, PROXY_SECRET_HEADER, rateLimitKey } from "../../src/lib/rateLimitKey.js";

const SECRET = "s".repeat(40);
const VERCEL_IP = "3.12.0.1";

function fromNext(headers: Record<string, string>) {
  return { ip: VERCEL_IP, headers };
}

describe("rateLimitKey", () => {
  it("keys the Next server's calls on the visitor it forwards", () => {
    const visitorA = fromNext({ [PROXY_SECRET_HEADER]: SECRET, [CLIENT_IP_HEADER]: "203.0.113.7" });
    const visitorB = fromNext({ [PROXY_SECRET_HEADER]: SECRET, [CLIENT_IP_HEADER]: "2001:db8::1" });

    expect(rateLimitKey(visitorA, SECRET)).toBe("203.0.113.7");
    expect(rateLimitKey(visitorB, SECRET)).toBe("2001:db8::1");
  });

  it("ignores a forwarded IP sent with the wrong secret", () => {
    const request = fromNext({ [PROXY_SECRET_HEADER]: "guess", [CLIENT_IP_HEADER]: "203.0.113.7" });
    expect(rateLimitKey(request, SECRET)).toBe(VERCEL_IP);
  });

  it("ignores a forwarded IP when no secret is configured", () => {
    const request = fromNext({ [PROXY_SECRET_HEADER]: SECRET, [CLIENT_IP_HEADER]: "203.0.113.7" });
    expect(rateLimitKey(request, undefined)).toBe(VERCEL_IP);
  });

  it("ignores a forwarded value that is not an IP", () => {
    const request = fromNext({ [PROXY_SECRET_HEADER]: SECRET, [CLIENT_IP_HEADER]: "random-key" });
    expect(rateLimitKey(request, SECRET)).toBe(VERCEL_IP);
  });

  it("keys direct callers on their own IP", () => {
    expect(rateLimitKey({ ip: "198.51.100.4", headers: {} }, SECRET)).toBe("198.51.100.4");
  });

  it("#137: the forwarded IP is the key only with the configured secret and a valid IP", () => {
    const ip = fc.oneof(fc.ipV4(), fc.ipV6());
    const notIp = fc.string().filter((value) => isIP(value) === 0);
    const configured = fc.option(fc.string({ minLength: 32, maxLength: 64 }), { nil: undefined });
    const tagged = <T>(trusted: boolean, value: fc.Arbitrary<T>) =>
      value.map((v) => ({ trusted, value: v as T | undefined }));

    const scenario = configured.chain((proxySecret) =>
      fc.record({
        proxySecret: fc.constant(proxySecret),
        requestIp: ip,
        secret: fc.oneof(
          tagged(proxySecret !== undefined, fc.constant(proxySecret)),
          tagged(
            false,
            fc.string().filter((s) => s !== proxySecret)
          ),
          tagged(false, fc.constant(undefined)),
          tagged(false, fc.constant([proxySecret ?? "x", "y"]))
        ),
        clientIp: fc.oneof(
          tagged(true, ip),
          tagged(false, notIp),
          tagged(false, fc.constant(undefined)),
          tagged(false, fc.tuple(ip, ip))
        ),
      })
    );

    fc.assert(
      fc.property(scenario, ({ proxySecret, requestIp, secret, clientIp }) => {
        const headers: Record<string, string | string[]> = {};
        if (secret.value !== undefined)
          headers[PROXY_SECRET_HEADER] = secret.value as string | string[];
        if (clientIp.value !== undefined)
          headers[CLIENT_IP_HEADER] = clientIp.value as string | string[];

        const expected = secret.trusted && clientIp.trusted ? clientIp.value : requestIp;
        expect(rateLimitKey({ ip: requestIp, headers }, proxySecret)).toBe(expected);
      })
    );
  });
});
