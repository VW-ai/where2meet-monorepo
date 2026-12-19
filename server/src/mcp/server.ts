/**
 * Public MCP endpoint, so AI agents can use Where2Meet as a tool.
 *
 * Stateless Streamable HTTP: every POST /mcp gets a fresh McpServer and
 * transport. Tools call the services in-process. There is no login; spend is
 * bounded by the per-IP rate limit on the route and a global daily budget.
 * @module mcp/server
 */

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { McpServer } from "@modelcontextprotocol/server";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { config } from "../lib/config.js";
import { createLogger } from "../lib/logger.js";
import { RATE_LIMITS } from "../lib/rateLimits.js";
import { takeDailySlot } from "./budget.js";
import { CreateMeetupInput, createMeetup, type CreateMeetupArgs } from "./createMeetup.js";
import {
  FindMeetingSpotInput,
  ToolInputError,
  findMeetingSpot,
  type FindMeetingSpotArgs,
} from "./findMeetingSpot.js";

const logger = createLogger("Mcp");

const SERVER_INFO = { name: "where2meet", title: "Where2Meet", version: "1.0.0" };

const INSTRUCTIONS =
  "Where2Meet finds a place that is convenient for everyone in a group. Use find_meeting_spot with " +
  "where each person starts and what kind of place they want. Use create_meetup to " +
  "make a shared meeting page the group can open, compare travel times on and vote in.";

const OVER_BUDGET =
  "Where2Meet has reached its daily limit for AI requests. Try again tomorrow, " +
  "or plan this meetup directly at https://www.where2meet.org";

function textResult(text: string, isError = false) {
  return { content: [{ type: "text" as const, text }], isError };
}

/**
 * Wraps a tool that may spend Google quota: takes a budget slot first, logs the call,
 * and turns errors into tool results the agent can read.
 * @param tool - Tool name, for logs
 * @param failure - Message for unexpected errors
 * @param run - The tool's work
 * @returns An MCP tool callback
 */
function paidTool<Args>(tool: string, failure: string, run: (args: Args) => Promise<object>) {
  return async (args: Args) => {
    if (!(await takeDailySlot("search", config.MCP_DAILY_SEARCH_BUDGET))) {
      logger.warn({ tool }, "MCP daily search budget spent");
      return textResult(OVER_BUDGET, true);
    }
    try {
      const result = await run(args);
      logger.info({ tool }, "MCP tool call");
      return {
        content: [{ type: "text" as const, text: JSON.stringify(result) }],
        structuredContent: result as Record<string, unknown>,
      };
    } catch (err) {
      if (err instanceof ToolInputError) {
        return textResult(err.message, true);
      }
      logger.error({ err, tool }, "MCP tool failed");
      return textResult(failure, true);
    }
  };
}

/**
 * Builds the MCP server with Where2Meet's tools.
 * @param db - Prisma client
 * @returns A server ready to connect to one transport
 */
export function createWhere2MeetMcpServer(db: PrismaClient): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });

  server.registerTool(
    "find_meeting_spot",
    {
      title: "Find a meeting spot",
      description:
        "Find a place convenient for all of 2-10 people. Give where each person starts " +
        "(address or lat/lng) and what kind of place they want. Returns the group's " +
        "midpoint and venues ranked so the person travelling furthest travels least, " +
        "with each person's straight-line distance.",
      inputSchema: FindMeetingSpotInput,
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    paidTool(
      "find_meeting_spot",
      "Where2Meet could not search right now. Please try again shortly.",
      (args: FindMeetingSpotArgs) => findMeetingSpot(db, args)
    )
  );

  server.registerTool(
    "create_meetup",
    {
      title: "Create a meetup",
      description:
        "Create a Where2Meet meeting page for 2-10 people. Returns shareUrl for the " +
        "group (each person sees travel times and votes on places) and organizerUrl, a " +
        "one-time link for the person who asked, which makes them the organizer.",
      inputSchema: CreateMeetupInput,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    paidTool(
      "create_meetup",
      "Where2Meet could not create the meetup. Please try again shortly.",
      (args: CreateMeetupArgs) => createMeetup(db, args)
    )
  );

  return server;
}

const METHOD_NOT_ALLOWED = {
  jsonrpc: "2.0",
  error: { code: -32000, message: "Method not allowed. This MCP server is stateless; use POST." },
  id: null,
};

/**
 * Registers POST /mcp, and 405 for GET and DELETE (no sessions, no server-initiated stream).
 * @param fastify - Fastify instance
 */
export function mcpRoutes(fastify: FastifyInstance): void {
  fastify.post(
    "/mcp",
    { config: RATE_LIMITS.mcp },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const server = createWhere2MeetMcpServer(fastify.db);
      // Plain JSON replies: no tool streams progress, and JSON passes cleanly
      // through the www.where2meet.org/mcp proxy and Cloudflare.
      const transport = new NodeStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      reply.raw.on("close", () => {
        void transport.close();
        void server.close();
      });
      await server.connect(transport);
      reply.hijack();
      await transport.handleRequest(request.raw, reply.raw, request.body);
    }
  );

  const notAllowed = async (_request: FastifyRequest, reply: FastifyReply) =>
    reply.status(405).header("allow", "POST").send(METHOD_NOT_ALLOWED);
  fastify.get("/mcp", notAllowed);
  fastify.delete("/mcp", notAllowed);
}
