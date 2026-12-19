/**
 * Fastify server setup module.
 *
 * Creates and configures the Fastify server with:
 * - CORS (enabled for all origins in dev)
 * - Pino logging (pretty in dev, JSON in prod)
 * - Rate limiting
 * - Error handling
 * - Database connection (Prisma)
 * - Health check routes
 * - Event routes
 * @module server
 */

import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { config, isTest, isProduction } from "./lib/config.js";
import { errorHandler } from "./utils/errorHandler.js";
import dbPlugin from "./plugins/db.js";
import cookiePlugin from "./plugins/cookie.js";
import ssePlugin from "./plugins/sse.js";
import { healthRoutes } from "./routes/health.js";
import { eventRoutes } from "./routes/events.js";
import { participantRoutes } from "./routes/participants.js";
import { venueRoutes } from "./routes/venues.js";
import { voteRoutes } from "./routes/votes.js";
import { directionsRoutes } from "./routes/directions.js";
import { sseRoutes } from "./routes/sse.js";
import { authRoutes } from "./routes/auth.js";
import { userRoutes } from "./routes/users.js";
import { amapRoutes } from "./routes/amap.js";
import { placesRoutes } from "./routes/places.js";
import { freeEventRoutes } from "./routes/free-events.js";
import { themeSubmissionRoutes } from "./routes/theme-submissions.js";
import { rateLimitKey } from "./lib/rateLimitKey.js";
import { mcpRoutes } from "./mcp/server.js";
import { organizerClaimRoutes } from "./routes/organizer-claims.js";
import { createGoogleIdTokenVerifier, type GoogleIdTokenVerifier } from "./lib/googleIdToken.js";

/**
 * Options for building the server.
 */
export interface BuildServerOptions {
  /** Register the rate limiter (default: production only). */
  rateLimits?: boolean;
  /** Google ID token verifier; null disables Google sign-in. Defaults from config. */
  googleVerifier?: GoogleIdTokenVerifier | null;
}

function defaultGoogleVerifier(): GoogleIdTokenVerifier | null {
  const clientId = config.GOOGLE_OAUTH_CLIENT_ID;
  return clientId ? createGoogleIdTokenVerifier({ clientId }) : null;
}

/**
 * Creates and configures a Fastify server instance.
 *
 * Configuration includes:
 * - Structured logging with Pino (disabled in tests)
 * - Per-route rate limits (on in production; tests opt in with `rateLimits: true`)
 * - Global error handler for consistent error responses
 * - Health check endpoints
 * @param options - Build options
 * @param options.rateLimits - Register the rate limiter (default: production only)
 * @param options.googleVerifier - Google ID token verifier (default: from config)
 * @returns Configured Fastify server instance (not yet listening)
 * @example
 * ```typescript
 * const server = await buildServer();
 *
 * // For testing
 * const response = await server.inject({ method: "GET", url: "/health" });
 *
 * // For production
 * await server.listen({ port: 3000 });
 * ```
 */
export async function buildServer({
  rateLimits = isProduction,
  googleVerifier = defaultGoogleVerifier(),
}: BuildServerOptions = {}) {
  const server = Fastify({
    logger: isTest
      ? false
      : {
          level: config.NODE_ENV === "production" ? "info" : "debug",
          redact: {
            paths: [
              "req.headers.authorization",
              "res.headers.authorization",
              "req.headers.cookie",
              'req.headers["x-w2m-proxy-secret"]',
              "res.headers['set-cookie']",
              "req.body.password",
              "req.body.passwordHash",
              "req.body.participantToken",
            ],
            censor: "[REDACTED]",
          },
          transport:
            config.NODE_ENV === "development"
              ? {
                  target: "pino-pretty",
                  options: {
                    colorize: true,
                    translateTime: "SYS:standard",
                    ignore: "pid,hostname",
                  },
                }
              : undefined,
        },
    // Railway's edge drops any client-sent X-Forwarded-For and writes
    // "<client>, <edge>", then an internal 100.64.0.0/10 hop connects to us.
    // Without trusting those two hops request.ip is the rotating proxy hop and
    // the rate limiter gives every request a fresh bucket.
    trustProxy: 2,
    requestIdHeader: "x-request-id",
    requestIdLogLabel: "requestId",
    disableRequestLogging: isTest,
  });

  const corsOriginsRaw = config.CORS_ORIGINS ?? config.CORS_ORIGIN;
  const corsAllowAllOrigins = corsOriginsRaw.trim() === "*";
  const corsAllowedOrigins = corsAllowAllOrigins
    ? []
    : corsOriginsRaw
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

  if (isProduction && corsAllowAllOrigins) {
    throw new Error(
      'Invalid CORS configuration: set `CORS_ORIGINS` (or `CORS_ORIGIN`) to an explicit comma-separated allowlist in production (do not use "*").'
    );
  }

  // Register CORS
  await server.register(cors, {
    origin: (origin, cb) => {
      // Non-browser requests (e.g. health checks, curl) often omit Origin.
      if (!origin) {
        cb(null, true);
        return;
      }
      if (corsAllowAllOrigins) {
        cb(null, true);
        return;
      }
      cb(null, corsAllowedOrigins.includes(origin));
    },
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  });

  // Only routes with `config.rateLimit` (see lib/rateLimits.ts) are limited.
  if (rateLimits) {
    await server.register(rateLimit, {
      global: false,
      keyGenerator: (request) => rateLimitKey(request, config.RATE_LIMIT_PROXY_SECRET),
      errorResponseBuilder: () => ({
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: "Too many requests, please try again later",
        },
      }),
    });
  }

  // Set error handler
  server.setErrorHandler(errorHandler);

  // Register database plugin
  await server.register(dbPlugin);

  // Register cookie plugin (needed for session auth)
  await server.register(cookiePlugin);

  // Register SSE plugin (depends on db)
  await server.register(ssePlugin);

  // Register routes
  await server.register(healthRoutes);
  await server.register(eventRoutes);
  await server.register(participantRoutes);
  await server.register(venueRoutes);
  await server.register(voteRoutes);
  await server.register(directionsRoutes);
  await server.register(sseRoutes);
  await server.register(authRoutes, { googleVerifier });
  await server.register(userRoutes);
  await server.register(amapRoutes);
  await server.register(placesRoutes);
  await server.register(freeEventRoutes);
  await server.register(themeSubmissionRoutes);
  await server.register(organizerClaimRoutes);
  await server.register(mcpRoutes);

  return server;
}

/**
 * Builds and starts the server.
 *
 * Listens on the configured HOST and PORT from environment variables.
 * Logs startup information on success.
 * @returns Running Fastify server instance
 * @throws Error if server fails to start (e.g., port in use)
 * @example
 * ```typescript
 * // In index.ts
 * startServer().catch((err) => {
 *   console.error("Failed to start:", err);
 *   process.exit(1);
 * });
 * ```
 */
export async function startServer() {
  const server = await buildServer();

  try {
    await server.listen({
      port: config.PORT,
      host: config.HOST,
    });

    server.log.info(
      `Server running at http://${config.HOST}:${String(config.PORT)} in ${config.NODE_ENV} mode`
    );

    return server;
  } catch (err) {
    server.log.error(err, "Failed to start server");
    throw err;
  }
}
