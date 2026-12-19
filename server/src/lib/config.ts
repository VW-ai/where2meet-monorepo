/**
 * Environment configuration module.
 *
 * Validates and provides typed access to environment variables
 * using Zod schemas. Fails fast on startup if configuration is invalid.
 * @module lib/config
 */

import { z } from "zod";

/**
 * Helper to transform string environment variables to numbers with defaults.
 * @param defaultValue - Default numeric value if env var is not set
 * @returns Zod schema that transforms string to number
 */
const stringToNumber = (defaultValue: number) =>
  z.string().default(String(defaultValue)).transform(Number).pipe(z.number());

/**
 * Environment configuration schema.
 *
 * Defines all expected environment variables with validation rules.
 */
const envSchema = z.object({
  // Server
  PORT: stringToNumber(3000).pipe(z.number().min(1).max(65535)),
  HOST: z.string().default("0.0.0.0"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // CORS: prefer `CORS_ORIGINS`; keep `CORS_ORIGIN` for backwards compatibility.
  // Comma-separated list of allowed origins or "*" for all (development only; production should use an explicit allowlist).
  CORS_ORIGINS: z.string().optional(),
  CORS_ORIGIN: z.string().default("*"),

  // Public origin of this API, for URLs the API hands to clients (venue photos).
  // Defaults to the domain Railway injects, then to localhost.
  PUBLIC_API_URL: z.url().optional(),
  RAILWAY_PUBLIC_DOMAIN: z.string().optional(),

  // Database
  DATABASE_URL: z.string().min(1),

  // Redis
  REDIS_URL: z.string().default("redis://localhost:6379"),

  // Rate Limiting
  // Shared with the Next.js server, which calls the API on visitors' behalf
  // from Vercel's IPs and forwards each visitor's IP alongside this secret.
  RATE_LIMIT_PROXY_SECRET: z.string().min(32).optional(),

  // Google Maps
  GOOGLE_MAPS_API_KEY: z.string().default(""),
  GEOCODE_CACHE_TTL_SECONDS: stringToNumber(2592000).pipe(z.number().min(0)), // 30 days
  GEOCODE_TIMEOUT_MS: stringToNumber(5000).pipe(z.number().min(100).max(30000)),

  // Google Places
  PLACES_SEARCH_CACHE_TTL_SECONDS: stringToNumber(3600).pipe(z.number().min(0)), // 1 hour
  PLACES_DETAILS_CACHE_TTL_SECONDS: stringToNumber(86400).pipe(z.number().min(0)), // 24 hours
  PLACES_PHOTO_CACHE_TTL_SECONDS: stringToNumber(86400).pipe(z.number().min(0)), // 24 hours
  PLACES_TIMEOUT_MS: stringToNumber(5000).pipe(z.number().min(100).max(30000)),

  // Google Directions
  DIRECTIONS_CACHE_TTL_SECONDS: stringToNumber(3600).pipe(z.number().min(0)), // 1 hour
  DIRECTIONS_TIMEOUT_MS: stringToNumber(10000).pipe(z.number().min(100).max(30000)), // 10 seconds

  // AMap (Gaode) Web Service API, used by events whose mapProvider is "amap".
  // Caching reuses the Google TTLs above for the matching operations.
  AMAP_WEB_SERVICE_KEY: z.string().default(""),
  AMAP_TIMEOUT_MS: stringToNumber(5000).pipe(z.number().min(100).max(30000)),

  // Public origin of the web app, for links the MCP tools hand back.
  PUBLIC_WEB_URL: z.url().default("https://www.where2meet.org"),

  // Paid venue searches the public MCP endpoint may make per UTC day, across all callers.
  // create_meetup calls take from the same budget, since they geocode every person.
  MCP_DAILY_SEARCH_BUDGET: stringToNumber(200).pipe(z.number().int().min(0)),

  // Google sign-in. Empty disables POST /api/auth/google.
  GOOGLE_OAUTH_CLIENT_ID: z.string().default(""),

  // Accounts that may review /nyc place suggestions, comma-separated emails.
  ADMIN_EMAILS: z.string().default(""),

  // SSE (Server-Sent Events)
  SSE_HEARTBEAT_INTERVAL_MS: stringToNumber(30000).pipe(z.number().min(1000)), // 30 seconds
  SSE_CONNECTION_TIMEOUT_MS: stringToNumber(3600000).pipe(z.number().min(60000)), // 1 hour
});

/**
 * Parsed and validated environment configuration type.
 */
export type Env = z.infer<typeof envSchema>;

/**
 * Parses and validates environment variables.
 * @returns Validated configuration object
 * @throws Error if any required env var is missing or invalid
 */
function loadConfig(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("Invalid environment configuration:");
    console.error(JSON.stringify(result.error.issues, null, 2));
    throw new Error("Invalid environment configuration");
  }

  return result.data;
}

/**
 * Validated environment configuration.
 *
 * Access typed environment variables through this object.
 * @example
 * ```typescript
 * import { config } from "./lib/config.js";
 *
 * console.log(`Server running on port ${config.PORT}`);
 * ```
 */
export const config = loadConfig();

/** Origin clients use to reach this API, without a trailing slash. */
export const publicApiUrl = (
  config.PUBLIC_API_URL ??
  (config.RAILWAY_PUBLIC_DOMAIN
    ? `https://${config.RAILWAY_PUBLIC_DOMAIN}`
    : `http://localhost:${String(config.PORT)}`)
).replace(/\/+$/, "");

/** True when NODE_ENV is "production" */
export const isProduction = config.NODE_ENV === "production";

/** True when NODE_ENV is "test" */
export const isTest = config.NODE_ENV === "test";
