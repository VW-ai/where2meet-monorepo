import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { Writable } from "node:stream";
import pino from "pino";
import { ReplyError } from "ioredis";
import { describeError, scrubCredentials, serializeError } from "../../src/lib/log-redaction.js";
import { createLogger } from "../../src/lib/logger.js";

const PASSWORD = "not-a-real-password-0123456789";

// The shape ioredis emits when Redis rejects the AUTH command
function authFailure(): Error {
  const err = new ReplyError("WRONGPASS invalid username-password pair or user is disabled.");
  Object.assign(err, { command: { name: "auth", args: ["default", PASSWORD] } });
  return err;
}

function captureLogs(): { lines: string[]; stream: Writable } {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      lines.push(chunk.toString());
      callback();
    },
  });
  return { lines, stream };
}

describe("log redaction", () => {
  it("drops Redis command arguments but keeps the failure details", () => {
    const serialized = serializeError(authFailure()) as Record<string, unknown>;

    expect(JSON.stringify(serialized)).not.toContain(PASSWORD);
    expect(serialized.type).toBe("ReplyError");
    expect(serialized.message).toContain("WRONGPASS");
    expect(serialized.command).toEqual({ name: "auth" });
  });

  it("redacts errors nested as a cause", () => {
    const wrapper = new Error("Redis publisher failed", { cause: authFailure() });

    expect(JSON.stringify(serializeError(wrapper))).not.toContain(PASSWORD);
  });

  it("masks credentials in connection URLs", () => {
    const err = new Error(
      `connect failed for redis://default:${PASSWORD}@redis.railway.internal:6379`
    );
    const serialized = JSON.stringify(serializeError(err));

    expect(serialized).not.toContain(PASSWORD);
    expect(serialized).toContain("redis://***@redis.railway.internal:6379");
    expect(scrubCredentials("postgresql://app:pw@db:5432/x")).toBe("postgresql://***@db:5432/x");
  });

  it("leaves non-error values untouched", () => {
    expect(serializeError("plain message")).toBe("plain message");
  });

  it("describes errors for console output without command data", () => {
    expect(describeError(authFailure())).toBe(
      "ReplyError: WRONGPASS invalid username-password pair or user is disabled."
    );
  });

  it("is the err serializer of the app logger and its children", () => {
    const child = createLogger("SSEPlugin") as unknown as Record<symbol, Record<string, unknown>>;
    expect(child[pino.symbols.serializersSym]?.err).toBe(serializeError);
  });

  it("keeps the AUTH password out of logged output", () => {
    const { lines, stream } = captureLogs();
    const log = pino({ serializers: { err: serializeError } }, stream);

    log.warn({ err: authFailure() }, "Redis publisher error");

    expect(lines.join("")).toContain("WRONGPASS");
    expect(lines.join("")).not.toContain(PASSWORD);
  });

  it("#3: no URL password or Redis command argument survives scrubbing or error serialization", () => {
    const scheme = fc.stringMatching(/^[a-z][a-z0-9+.-]{0,9}$/);
    const user = fc.stringMatching(/^[A-Za-z0-9_-]{0,12}$/);
    const password = fc.stringMatching(/^[A-Za-z0-9!$%^&*()_+=~.:;-]{12,32}$/);
    const host = fc.domain();
    const text = fc.string({ maxLength: 40 });

    fc.assert(
      fc.property(scheme, user, password, host, text, text, (s, u, pw, h, before, after) => {
        fc.pre(!before.includes(pw) && !after.includes(pw) && !h.includes(pw));
        const scrubbed = scrubCredentials(`${before} ${s}://${u}:${pw}@${h}:6379 ${after}`);
        expect(scrubbed).not.toContain(pw);
        expect(scrubbed).toContain(`@${h}:6379`);
      })
    );

    const arg = fc.stringMatching(/^[A-Za-z0-9]{12,24}$/);
    const command = fc.record({
      name: fc.constantFrom("auth", "get", "set", "setex", "publish", "hset"),
      args: fc.array(arg, { minLength: 1, maxLength: 4 }),
    });
    fc.assert(
      fc.property(command, command, password, host, (outer, inner, pw, h) => {
        const cause = Object.assign(new ReplyError(`connect to redis://default:${pw}@${h}`), {
          command: inner,
        });
        const err = Object.assign(new Error("Redis error", { cause }), { command: outer });
        const serialized = serializeError(err) as { command?: { name?: string } };
        const json = JSON.stringify(serialized);
        for (const secret of [...outer.args, ...inner.args, pw]) {
          expect(json).not.toContain(secret);
        }
        expect(serialized.command?.name).toBe(outer.name);
      })
    );
  });
});
