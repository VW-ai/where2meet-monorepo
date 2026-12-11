import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/features/landing/ui/site-footer';
import { SiteHeader } from '@/features/landing/ui/site-header';
import { createMetadata, SITE_CONFIG } from '@/lib/seo/metadata';

const MCP_URL = 'https://www.where2meet.org/mcp';

export const metadata: Metadata = createMetadata({
  title: 'MCP API reference',
  description:
    'Reference for the Where2Meet MCP server: endpoint, tools, parameters, responses, errors and limits. Connect Claude, ChatGPT, Claude Code or Cursor with no API key.',
  canonical: '/developers',
  robots: { index: true, follow: true },
});

const link = 'font-semibold text-[#bd3843]';
const card = 'rounded-[28px] bg-white p-5 shadow-[0_4px_24px_rgba(23,37,45,0.1)] sm:p-6';
const pre =
  'mt-2 overflow-x-auto rounded-xl bg-[#f4f5f7] px-3 py-2 font-mono text-xs leading-relaxed text-[#21252b]';
const muted = 'text-sm leading-relaxed text-[#666b73]';

type Row = [name: string, type: string, required: string, description: ReactNode];

function Code({ children }: { children: ReactNode }) {
  return <code className="font-mono text-xs text-[#21252b]">{children}</code>;
}

function Table({
  head,
  rows,
  codeFirst = false,
}: {
  head: string[];
  rows: ReactNode[][];
  codeFirst?: boolean;
}) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table
        className={`w-full border-collapse text-left text-sm ${codeFirst ? 'min-w-[36rem]' : ''}`}
      >
        <thead>
          <tr className="border-b border-[#e3e6ea] text-xs text-[#666b73]">
            {head.map((cell) => (
              <th key={cell} className="py-2 pr-4 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-[#f0f2f4] align-top">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={`py-2 pr-4 ${j === 0 ? 'whitespace-nowrap font-medium' : 'text-[#666b73]'}`}
                >
                  {j === 0 && codeFirst ? <Code>{cell}</Code> : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Params({ rows }: { rows: Row[] }) {
  return <Table codeFirst head={['Parameter', 'Type', 'Required', 'Description']} rows={rows} />;
}

function Fields({ rows }: { rows: [string, string, ReactNode][] }) {
  return <Table codeFirst head={['Field', 'Type', 'Description']} rows={rows} />;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className={`${card} scroll-mt-6`}>
      <h2 className="text-lg font-bold tracking-[-0.3px]">{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}

const toc = [
  ['overview', 'Overview'],
  ['connect', 'Connect'],
  ['find-meeting-spot', 'find_meeting_spot'],
  ['create-meetup', 'create_meetup'],
  ['errors', 'Errors'],
  ['limits', 'Limits'],
];

const findRequest = `curl ${MCP_URL} \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -d '{
    "jsonrpc": "2.0", "id": 1, "method": "tools/call",
    "params": {
      "name": "find_meeting_spot",
      "arguments": {
        "origins": [
          { "name": "Ana", "address": "Williamsburg, Brooklyn, NY" },
          { "name": "Bo",  "address": "Astoria, Queens, NY" },
          { "name": "Cy",  "address": "Times Square, New York, NY" }
        ],
        "what": "coffee shop",
        "limit": 3
      }
    }
  }'`;

const findResponse = `{
  "midpoint": { "lat": 40.7398, "lng": -73.9507 },
  "origins": [
    { "name": "Ana", "address": "Williamsburg, Brooklyn, NY, USA", "lat": 40.7081, "lng": -73.9571 },
    ...
  ],
  "venues": [
    {
      "name": "Sweetleaf Coffee Roasters",
      "address": "10-93 Jackson Ave, Long Island City, NY 11101, USA",
      "lat": 40.7433, "lng": -73.9516,
      "rating": 4.4,
      "googleMapsUrl": "https://www.google.com/maps/search/?api=1&query=Sweetleaf+Coffee+Roasters&query_place_id=...",
      "distancesKm": [
        { "name": "Ana", "km": 3.9 },
        { "name": "Bo", "km": 3.3 },
        { "name": "Cy", "km": 3.3 }
      ],
      "maxDistanceKm": 3.9
    },
    ...
  ],
  "attribution": "Venue data from Google Maps. Distances are straight-line.",
  "planWithGroup": "To let the group see live travel times, vote and share one link, call create_meetup with the same people."
}`;

const createArguments = `{
  "title": "Friday coffee",
  "people": [
    { "name": "Ana", "address": "Williamsburg, Brooklyn, NY" },
    { "name": "Bo",  "address": "Astoria, Queens, NY" }
  ],
  "meetingTime": "2026-12-12T19:00:00-05:00",
  "timeZone": "America/New_York"
}`;

const createResponse = `{
  "shareUrl": "https://www.where2meet.org/m/<code>",
  "organizerUrl": "https://www.where2meet.org/meet/evt_.../claim#<one-time code>",
  "people": [
    { "name": "Ana", "address": "Williamsburg, Brooklyn, NY, USA" },
    { "name": "Bo", "address": "Astoria, Queens, NY, USA" }
  ],
  "howToUse": "Send shareUrl to the group ..."
}`;

const setups: [string, string, string][] = [
  ['Claude', 'Settings → Connectors → add a custom connector with this URL.', MCP_URL],
  [
    'ChatGPT',
    'Turn on developer mode in Settings, then add a connector with this URL and no authentication.',
    MCP_URL,
  ],
  [
    'Claude Code',
    'Run once in a terminal:',
    `claude mcp add --transport http where2meet ${MCP_URL}`,
  ],
  [
    'Cursor and other clients',
    'Add a remote server to the MCP config:',
    `{ "mcpServers": { "where2meet": { "url": "${MCP_URL}" } } }`,
  ],
];

export default function DevelopersPage() {
  return (
    <div className="min-h-screen bg-[#eef1f4] text-[#21252b]">
      <SiteHeader className="mx-auto max-w-3xl px-4 pt-4 sm:pt-5" />

      <main className="mx-auto max-w-3xl px-4 pb-10 pt-8">
        <h1 className="text-2xl font-bold tracking-[-0.6px]">Where2Meet MCP API</h1>
        <p className={`mt-2 ${muted}`}>
          Reference for the Model Context Protocol server that lets AI assistants and agents find a
          place for a group to meet and create a meeting page the group can vote on.
        </p>
        <nav aria-label="On this page" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {toc.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="font-medium text-[#bd3843] hover:underline">
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-5 space-y-5">
          <Section id="overview" title="Overview">
            <Table
              head={['Item', 'Value']}
              rows={[
                ['Endpoint', <Code key="u">{MCP_URL}</Code>],
                [
                  'Transport',
                  'MCP Streamable HTTP, stateless: POST only, JSON responses, no session ID. GET and DELETE return 405.',
                ],
                ['Protocol', 'MCP 2026-07-28. Clients on 2025 protocol versions also work.'],
                ['Authentication', 'None. No account or API key.'],
                ['Tools', 'find_meeting_spot (read-only), create_meetup (creates a meeting)'],
                ['Data', 'Geocoding and venues from Google Maps. Distances are straight-line.'],
              ]}
            />
          </Section>

          <Section id="connect" title="Connect">
            {setups.map(([app, steps, snippet]) => (
              <div key={app}>
                <h3 className="text-sm font-semibold">{app}</h3>
                <p className={muted}>{steps}</p>
                <pre className={pre}>{snippet}</pre>
              </div>
            ))}
          </Section>

          <Section id="find-meeting-spot" title="find_meeting_spot">
            <p className={muted}>
              Finds the middle of 2 to 10 starting points and searches around it for the kind of
              place asked for. Venues are ranked by the longest trip: the place where the person who
              travels furthest travels least comes first. Read-only.
            </p>
            <h3 className="text-sm font-semibold">Parameters</h3>
            <Params
              rows={[
                ['origins', 'object[]', 'yes', '2 to 10 starting points, one per person.'],
                [
                  'origins[].name',
                  'string',
                  'no',
                  'Who starts here, up to 50 characters. Default "Person N".',
                ],
                [
                  'origins[].address',
                  'string',
                  'one of',
                  'Street address, station or neighborhood, up to 255 characters.',
                ],
                ['origins[].lat, lng', 'number', 'one of', 'Coordinates, instead of an address.'],
                [
                  'what',
                  'string',
                  'yes',
                  'Kind of place, e.g. "coffee shop", "ramen", "park". Up to 100 characters.',
                ],
                ['limit', 'integer', 'no', 'Venues to return, 1 to 8. Default 5.'],
              ]}
            />
            <h3 className="text-sm font-semibold">Response</h3>
            <p className={muted}>
              <Code>structuredContent</Code> holds the object below; <Code>content[0].text</Code>{' '}
              holds the same object as JSON text.
            </p>
            <Fields
              rows={[
                ['midpoint', '{ lat, lng }', 'Center of the smallest circle around all origins.'],
                ['origins[]', 'object[]', 'Each origin as resolved: name, address, lat, lng.'],
                ['venues[]', 'object[]', 'Ranked venues, shortest longest trip first.'],
                ['venues[].name, address', 'string', 'From Google Maps.'],
                ['venues[].lat, lng', 'number', 'Venue location.'],
                ['venues[].rating', 'number | null', 'Google rating, 1 to 5.'],
                ['venues[].googleMapsUrl', 'string', 'Opens the venue in Google Maps.'],
                [
                  'venues[].distancesKm[]',
                  '{ name, km }[]',
                  'Straight-line distance from each origin, in input order.',
                ],
                ['venues[].maxDistanceKm', 'number', 'The longest of those distances.'],
                ['attribution', 'string', 'Show this with the results.'],
                ['planWithGroup', 'string', 'A hint to follow up with create_meetup.'],
              ]}
            />
            <h3 className="text-sm font-semibold">Example request</h3>
            <pre className={pre}>{findRequest}</pre>
            <h3 className="text-sm font-semibold">Example response (structuredContent, trimmed)</h3>
            <pre className={pre}>{findResponse}</pre>
          </Section>

          <Section id="create-meetup" title="create_meetup">
            <p className={muted}>
              Creates a Where2Meet meeting with everyone in it. Each person can open the share link
              to see real travel times by car, transit, walking or bike and vote on places. Not
              read-only: every call creates a new meeting.
            </p>
            <h3 className="text-sm font-semibold">Parameters</h3>
            <Params
              rows={[
                ['title', 'string', 'yes', 'Meeting name, up to 100 characters.'],
                ['people', 'object[]', 'yes', '2 to 10 people.'],
                ['people[].name', 'string', 'yes', 'Up to 50 characters.'],
                [
                  'people[].address',
                  'string',
                  'yes',
                  'Where this person starts, up to 255 characters.',
                ],
                [
                  'meetingTime',
                  'string',
                  'no',
                  'ISO 8601 with offset, e.g. 2026-12-12T19:00:00-05:00.',
                ],
                [
                  'timeZone',
                  'string',
                  'no',
                  'IANA zone, e.g. America/New_York. Used only with meetingTime.',
                ],
              ]}
            />
            <h3 className="text-sm font-semibold">Response</h3>
            <Fields
              rows={[
                ['shareUrl', 'string', 'Link for the whole group.'],
                [
                  'organizerUrl',
                  'string',
                  'One-time link that makes whoever opens it the organizer, who can lock in the final place. Works once, expires after 7 days. Give it only to the person who asked.',
                ],
                [
                  'people[]',
                  '{ name, address }[]',
                  'Each person with the address as Google resolved it.',
                ],
                ['howToUse', 'string', 'Plain-language instructions to pass on.'],
              ]}
            />
            <h3 className="text-sm font-semibold">Example arguments</h3>
            <pre className={pre}>{createArguments}</pre>
            <h3 className="text-sm font-semibold">Example response (structuredContent)</h3>
            <pre className={pre}>{createResponse}</pre>
          </Section>

          <Section id="errors" title="Errors">
            <p className={muted}>
              Problems with a call come back as a normal tool result with <Code>isError: true</Code>{' '}
              and a message in <Code>content[0].text</Code>, so the assistant can read it and
              correct itself.
            </p>
            <Table
              head={['Case', 'Message']}
              rows={[
                [
                  'Bad arguments',
                  'Input validation error: Invalid arguments for tool find_meeting_spot: origins: Too small: expected array to have >=2 items',
                ],
                ['Unknown address', 'Could not find the address "Atlantis" for Cy.'],
                [
                  'Daily limit reached',
                  'Where2Meet has reached its daily limit for AI requests. Try again tomorrow, or plan this meetup directly at https://www.where2meet.org',
                ],
                [
                  'Upstream failure',
                  'Where2Meet could not search right now. Please try again shortly. (create_meetup: could not create the meetup.)',
                ],
              ]}
            />
            <p className={muted}>HTTP-level errors:</p>
            <Table
              head={['Status', 'When']}
              rows={[
                ['405', 'GET or DELETE on the endpoint. Only POST is served.'],
                [
                  '429',
                  'More than 60 requests a minute from one IP. Body: { "error": { "code": "RATE_LIMIT_EXCEEDED" } }',
                ],
              ]}
            />
          </Section>

          <Section id="limits" title="Limits">
            <Table
              head={['Limit', 'Value']}
              rows={[
                ['Requests per IP', '60 a minute'],
                ['Tool calls, all clients together', '200 a day (UTC). Both tools count.'],
                ['People per call', '2 to 10'],
                ['Venues per search', 'Up to 8'],
                ['Organizer link', 'One use, 7 days'],
              ]}
            />
            <p className={muted}>
              Need more, or building something on top of it? Email{' '}
              <a href={`mailto:${SITE_CONFIG.email}`} className={link}>
                {SITE_CONFIG.email}
              </a>
              .
            </p>
          </Section>
        </div>
      </main>
      <SiteFooter className="mx-auto max-w-3xl px-4 pb-8" />
    </div>
  );
}
