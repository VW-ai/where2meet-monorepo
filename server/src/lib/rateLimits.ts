/**
 * Per-route rate limits, keyed per client IP (see rateLimitKey). They exist to
 * stop scripts from spending our paid map quota or guessing passwords, so
 * routes outside these classes are not limited at all. Each route counts in
 * its own bucket.
 */
export const RATE_LIMITS = {
  /**
   * Routes that call Google or AMap. Opening a venue costs one details and one
   * directions call; 60 a minute per route covers six people on one Wi-Fi each
   * opening a venue every six seconds.
   */
  maps: { rateLimit: { max: 60, timeWindow: "1 minute" } },
  /**
   * Venue photos. Every search shows a photo per result card, so a few
   * searches on one Wi-Fi pass 60 quickly. Google's daily photo cap bounds spend.
   */
  photos: { rateLimit: { max: 300, timeWindow: "1 minute" } },
  /** Password guessing and account spam. */
  auth: { rateLimit: { max: 10, timeWindow: "15 minutes" } },
  /** Meeting spam. A real organizer creates a handful a day. */
  eventCreate: { rateLimit: { max: 30, timeWindow: "1 hour" } },
  /**
   * The free events list reads only our database, but it is public and unauthenticated.
   * A map page asks once per view or switch, so 60 a minute leaves room for a shared Wi-Fi.
   */
  freeEvents: { rateLimit: { max: 60, timeWindow: "1 minute" } },
  /**
   * Place suggestions for the /nyc maps. Each one asks Google for the place's details, and a
   * signed-in account is also capped per day, so this only stops a script cycling accounts.
   */
  suggestions: { rateLimit: { max: 20, timeWindow: "1 hour" } },
  /**
   * The public MCP endpoint for AI agents. One tool call is one request, plus a few
   * for listing tools. Spend is bounded by the daily budget in mcp/budget.ts, not this.
   */
  mcp: { rateLimit: { max: 60, timeWindow: "1 minute" } },
} as const;
