/**
 * Daily spending budget for MCP tool calls.
 *
 * AI agents call far more than people do, and per-IP limits do not hold
 * against agents that rotate addresses, so every paid MCP call first takes a
 * slot from one global per-day counter in Redis.
 * @module mcp/budget
 */

import { redis } from "../lib/redis.js";
import { createLogger } from "../lib/logger.js";

const logger = createLogger("McpBudget");

const TWO_DAYS_SECONDS = 2 * 24 * 60 * 60;

function budgetKey(kind: string, now: Date): string {
  return `mcp:budget:${kind}:${now.toISOString().slice(0, 10)}`;
}

/**
 * Takes one slot from today's (UTC) budget.
 * Fails closed: if Redis cannot count, the call is refused rather than spending unmetered.
 * @param kind - Budget name, e.g. "search"
 * @param limit - Slots per UTC day
 * @param now - Current time
 * @returns True when a slot was taken
 */
export async function takeDailySlot(
  kind: string,
  limit: number,
  now = new Date()
): Promise<boolean> {
  const key = budgetKey(kind, now);
  try {
    const used = await redis.incr(key);
    if (used === 1) {
      await redis.expire(key, TWO_DAYS_SECONDS);
    }
    return used <= limit;
  } catch (err) {
    logger.error({ err, kind }, "MCP budget counter unavailable");
    return false;
  }
}
