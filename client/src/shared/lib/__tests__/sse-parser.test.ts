import fc from 'fast-check';
import { createSSEParser, type SSEMessage } from '@/shared/lib/sse-parser';

const encoder = new TextEncoder();

function parse(chunks: Array<string | Uint8Array>): SSEMessage[] {
  const messages: SSEMessage[] = [];
  const push = createSSEParser((message) => messages.push(message));
  for (const chunk of chunks) push(typeof chunk === 'string' ? encoder.encode(chunk) : chunk);
  return messages;
}

const RENAME_DATA =
  '{"event":{"id":"evt_1792167269143_bqAdVLMBseGmhgHK","title":"Café SSE test, split reads before fix","meetingTime":"2026-10-21T00:00:00.000Z","publishedAt":null,"publishedVenueId":null}}';
const RENAME = `event: event:updated\ndata: ${RENAME_DATA}\n\n`;
const RENAME_MESSAGE: SSEMessage = { event: 'event:updated', data: RENAME_DATA, id: '' };

describe('createSSEParser', () => {
  it.each([
    ['LF', RENAME],
    ['CRLF', RENAME.replaceAll('\n', '\r\n')],
  ])('reads a message with %s line ends split into two reads at any byte', (_, text) => {
    const bytes = encoder.encode(text);
    const dropped = [];
    for (let at = 1; at < bytes.length; at++) {
      const messages = parse([bytes.subarray(0, at), bytes.subarray(at)]);
      if (JSON.stringify(messages) !== JSON.stringify([RENAME_MESSAGE])) dropped.push(at);
    }
    expect(dropped).toEqual([]);
  });

  it('reads a message that arrives one byte per read', () => {
    const bytes = encoder.encode(RENAME);
    const chunks = Array.from(bytes, (_, i) => bytes.subarray(i, i + 1));
    expect(parse(chunks)).toEqual([RENAME_MESSAGE]);
  });

  it('reads two messages from one read, in order', () => {
    const changed =
      '{"eventId":"evt_1792167269143_bqAdVLMBseGmhgHK","seq":1,"venueId":"ChIJme4A6d5bwokR7QwUdTNRp5E","voterId":"686b6702-ab7e-4130-9ced-4b9a41dcf54f","delta":1,"voteCount":1,"totalVotes":1,"updatedAt":"2026-10-16T17:58:31.100Z"}';
    const statistics =
      '{"eventId":"evt_1792167269143_bqAdVLMBseGmhgHK","seq":2,"venues":[{"venueId":"ChIJme4A6d5bwokR7QwUdTNRp5E","voteCount":1,"voterIds":["686b6702-ab7e-4130-9ced-4b9a41dcf54f"],"voterNames":["686b6702-ab7e-4130-9ced-4b9a41dcf54f"]}],"totalVotes":1,"updatedAt":"2026-10-16T17:58:31.104Z"}';
    expect(
      parse([
        `event: vote:changed\ndata: ${changed}\n\nevent: vote:statistics\ndata: ${statistics}\n\n`,
      ])
    ).toEqual([
      { event: 'vote:changed', data: changed, id: '' },
      { event: 'vote:statistics', data: statistics, id: '' },
    ]);
  });

  it('accepts CRLF and CR line ends, even with CRLF split across reads', () => {
    expect(
      parse(['event: heartbeat\r\ndata: one\r', '\ndata: two\r\n\r\n', 'data: three\r\r'])
    ).toEqual([
      { event: 'heartbeat', data: 'one\ntwo', id: '' },
      { event: 'message', data: 'three', id: '' },
    ]);
  });

  it('joins several data lines with a newline', () => {
    expect(parse(['data: first\ndata:second\ndata\n\n'])).toEqual([
      { event: 'message', data: 'first\nsecond\n', id: '' },
    ]);
  });

  it('skips comments and unknown fields, keeps the last id, and ignores retry', () => {
    expect(
      parse([
        ': keep-alive\n\n',
        'id: 7\nretry: 3000\nevent: close\ncolor: red\ndata: {"reason":"server_shutdown"}\n\n',
        'event: heartbeat\ndata: {}\n\n',
      ])
    ).toEqual([
      { event: 'close', data: '{"reason":"server_shutdown"}', id: '7' },
      { event: 'heartbeat', data: '{}', id: '7' },
    ]);
  });

  it('starts the next read clean after the callback throws', () => {
    const messages: SSEMessage[] = [];
    const push = createSSEParser((message) => {
      if (message.data === 'one') throw new Error('handler broke');
      messages.push(message);
    });
    expect(() => push(encoder.encode('data: one\n\ndata: two\n\n'))).toThrow('handler broke');
    push(encoder.encode('data: three\n\n'));
    expect(messages).toEqual([{ event: 'message', data: 'three', id: '' }]);
  });

  it('strips a leading BOM and one space, keeps an empty data line, and checks id values', () => {
    expect(
      parse([
        new Uint8Array([0xef, 0xbb, 0xbf]),
        'data:\n\n',
        'id: 1\ndata:  two\n\n',
        'id: bad\0id\ndata: three\n\n',
        'id\ndata: four\n\n',
      ])
    ).toEqual([
      { event: 'message', data: '', id: '' },
      { event: 'message', data: ' two', id: '1' },
      { event: 'message', data: 'three', id: '1' },
      { event: 'message', data: 'four', id: '' },
    ]);
  });

  it('forgets the event type when a blank line ends a message with no data', () => {
    expect(parse(['event: vote:changed\n\ndata: {}\n\n'])).toEqual([
      { event: 'message', data: '{}', id: '' },
    ]);
  });
});

// A value on one line: no line break, any script, emoji included.
const lineText = fc
  .string({ unit: 'grapheme', maxLength: 12 })
  .map((text) => text.replace(/[\r\n]/g, ''));
const lineEnd = fc.constantFrom('\n', '\r\n', '\r');

const sentMessage = fc.record({
  comments: fc.array(lineText, { maxLength: 2 }),
  event: fc.option(lineText.filter((name) => name !== '')),
  id: fc.option(lineText.map((id) => id.replace(/\0/g, ''))),
  retry: fc.boolean(),
  data: fc.array(lineText, { minLength: 1, maxLength: 3 }),
});

type Sent = { lines: string[]; ends: string[] };

/** The stream's text, each line with its own line end. */
function encodeStream(messages: Sent[]): string {
  let text = '';
  let previousEnd = '';
  for (const { lines, ends } of messages) {
    lines.forEach((line, i) => {
      // "\r" then an empty "\n" line would read as one CRLF, so that blank line takes CRLF instead.
      const end = previousEnd === '\r' && line === '' && ends[i] === '\n' ? '\r\n' : ends[i];
      text += line + end;
      previousEnd = end;
    });
  }
  return text;
}

describe('createSSEParser properties', () => {
  it('#75: any split of a stream into reads yields the messages the server sent', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(sentMessage, fc.array(lineEnd, { minLength: 9, maxLength: 9 })), {
          minLength: 1,
          maxLength: 4,
        }),
        fc.array(fc.nat(), { maxLength: 8 }),
        (sent, cuts) => {
          const expected: SSEMessage[] = [];
          let lastId = '';
          const stream: Sent[] = sent.map(([message, ends]) => {
            if (message.id !== null) lastId = message.id;
            expected.push({
              event: message.event ?? 'message',
              data: message.data.join('\n'),
              id: lastId,
            });
            const lines = [
              ...message.comments.map((comment) => `:${comment}`),
              ...(message.event === null ? [] : [`event: ${message.event}`]),
              ...(message.id === null ? [] : [`id: ${message.id}`]),
              ...(message.retry ? ['retry: 3000'] : []),
              ...message.data.map((line) => `data: ${line}`),
              '',
            ];
            return { lines, ends };
          });
          const bytes = encoder.encode(encodeStream(stream));
          const at = [...new Set(cuts.map((cut) => cut % (bytes.length + 1)))].sort(
            (a, b) => a - b
          );
          const chunks = [0, ...at].map((start, i) =>
            bytes.subarray(start, [...at, bytes.length][i])
          );

          expect(parse(chunks)).toEqual(expected);
        }
      )
    );
  });
});
