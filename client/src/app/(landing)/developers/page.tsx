import type { Metadata } from 'next';
import { SiteFooter } from '@/features/landing/ui/site-footer';
import { SiteHeader } from '@/features/landing/ui/site-header';
import { createMetadata, SITE_CONFIG } from '@/lib/seo/metadata';

const MCP_URL = 'https://www.where2meet.org/mcp';

export const metadata: Metadata = createMetadata({
  title: 'Use Where2Meet from AI assistants',
  description:
    'Connect Where2Meet to Claude, ChatGPT, Claude Code or Cursor over MCP. Your assistant can find a convenient place for a group to meet and create a meeting page the group can vote on.',
  canonical: '/developers',
  robots: { index: true, follow: true },
});

const link = 'font-semibold text-[#bd3843]';
const code =
  'mt-2 block overflow-x-auto rounded-xl bg-[#f4f5f7] px-3 py-2 font-mono text-xs leading-relaxed text-[#21252b]';

const setups = [
  {
    app: 'Claude',
    steps: 'In Claude, open Settings, then Connectors, and add a custom connector with this URL.',
    snippet: MCP_URL,
  },
  {
    app: 'ChatGPT',
    steps:
      'Turn on developer mode in Settings, then add a new connector with this URL and no authentication.',
    snippet: MCP_URL,
  },
  {
    app: 'Claude Code',
    steps: 'Run this once in a terminal:',
    snippet: `claude mcp add --transport http where2meet ${MCP_URL}`,
  },
  {
    app: 'Cursor and other MCP clients',
    steps: 'Add a remote server to the MCP config file:',
    snippet: `{ "mcpServers": { "where2meet": { "url": "${MCP_URL}" } } }`,
  },
];

export default function DevelopersPage() {
  return (
    <div className="min-h-screen bg-[#eef1f4] text-[#21252b]">
      <SiteHeader className="mx-auto max-w-xl px-4 pt-4 sm:pt-5" />

      <main className="mx-auto max-w-xl px-4 pb-10 pt-8">
        <h1 className="mb-4 text-2xl font-bold tracking-[-0.6px]">
          Use Where2Meet from AI assistants
        </h1>
        <div className="space-y-5 rounded-[28px] bg-white p-5 shadow-[0_4px_24px_rgba(23,37,45,0.1)] sm:p-6">
          <section>
            <h2 className="text-sm font-semibold">What your assistant can do</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#666b73]">
              Where2Meet has an MCP server, so an AI assistant can plan where a group meets. Ask
              something like &ldquo;Ana is in Williamsburg, Bo in Astoria and I&apos;m near Times
              Square. Find a coffee shop that&apos;s easy for all of us and make a page we can vote
              on.&rdquo;
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[#666b73]">
              <li>
                <span className="font-semibold text-[#21252b]">find_meeting_spot</span> takes where
                2 to 10 people start and what kind of place they want, and returns places ranked so
                the person who travels furthest travels least.
              </li>
              <li>
                <span className="font-semibold text-[#21252b]">create_meetup</span> makes a meeting
                page with everyone on it. It returns a link for the group, where each person sees
                real travel times and votes, and a one-time link that makes you the organizer.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-semibold">Connect it</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#666b73]">
              The server address is <code className="font-mono text-xs">{MCP_URL}</code>. No account
              or API key is needed.
            </p>
            <div className="mt-3 space-y-4">
              {setups.map((setup) => (
                <div key={setup.app}>
                  <h3 className="text-sm font-semibold">{setup.app}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#666b73]">{setup.steps}</p>
                  <code className={code}>{setup.snippet}</code>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold">Limits</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#666b73]">
              Assistants share a daily limit on searches. When it runs out, the tools say so and
              point to where2meet.org, which keeps working as usual. Distances from
              find_meeting_spot are straight-line; the meeting page shows real trip times. Venue
              data comes from Google Maps.
            </p>
          </section>

          <p className="text-sm leading-relaxed text-[#666b73]">
            Building something with it, or hit a problem? Email{' '}
            <a href={`mailto:${SITE_CONFIG.email}`} className={link}>
              {SITE_CONFIG.email}
            </a>
            .
          </p>
        </div>
      </main>
      <SiteFooter className="mx-auto max-w-xl px-4 pb-8" />
    </div>
  );
}
