import '@fontsource/anton/latin-400.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import catLogo from '@/components/cat/logo.svg';
import type { PhotoCredit } from '@/features/blog/lib/photos';
import type { Invitation, VenueKind } from '@/features/invitation/model/invitation';
import { BigWord, Ticket, TicketBackdrop } from '@/features/invitation/ui/ticket';

interface Sample {
  title: string;
  kind: VenueKind;
  venue: string;
  address: string;
  photo: string;
  credit: PhotoCredit;
  date: string;
  time: string;
  host: string;
  going: string;
}

/** Example plans whose place is set, at real places with photos of them. */
export const TICKETS = {
  dinner: {
    title: 'Birthday dinner',
    kind: 'food',
    venue: 'Balthazar',
    address: '80 Spring St, New York',
    photo: '/home/ticket-food.jpg',
    credit: {
      author: 'Ralph Daily',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Balthazar_on_Spring_Street.jpg',
      cropped: true,
    },
    date: 'Fri, Oct 16',
    time: '7:30 PM',
    host: 'Mia',
    going: 'MSLJ',
  },
  drinks: {
    title: 'After work',
    kind: 'drinks',
    venue: 'The Dead Rabbit',
    address: '30 Water St, New York',
    photo: '/home/ticket-drinks.jpg',
    credit: {
      author: 'loustejskal.com',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Dead_Rabbit,_30_Water_St,_New_York,_NY.jpg',
      cropped: true,
    },
    date: 'Thu, Oct 22',
    time: '6:00 PM',
    host: 'Kai',
    going: 'KAB',
  },
  hoops: {
    title: 'Pickup game',
    kind: 'place',
    venue: 'Rucker Park',
    address: 'W 155th St, New York',
    photo: '/home/ticket-court.jpg',
    credit: {
      author: 'Stefano Brivio',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Rucker_Park.jpg',
      cropped: true,
    },
    date: 'Sat, Oct 17',
    time: '11:00 AM',
    host: 'Jay',
    going: 'JLSKB',
  },
  picnic: {
    title: 'Picnic',
    kind: 'place',
    venue: 'Union Square Park',
    address: 'E 17th St, New York',
    photo: '/home/ticket-park.jpg',
    credit: {
      author: 'Billie Grace Ward',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Union_Square_(30782679797).jpg',
      cropped: true,
    },
    date: 'Sun, Oct 18',
    time: '1:00 PM',
    host: 'Sam',
    going: 'SMLAJKB',
  },
  eve: {
    title: 'Christmas Eve',
    kind: 'food',
    venue: 'Balthazar',
    address: '80 Spring St, New York',
    photo: '/home/ticket-food.jpg',
    credit: {
      author: 'Ralph Daily',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Balthazar_on_Spring_Street.jpg',
      cropped: true,
    },
    date: 'Thu, Dec 24',
    time: '7:30 PM',
    host: 'Mia',
    going: 'MSLJ',
  },
  tavern: {
    title: 'Holiday drinks',
    kind: 'drinks',
    venue: "Pete's Tavern",
    address: '129 E 18th St, New York',
    photo: '/home/ticket-tavern.jpg',
    credit: {
      author: 'Ajay Suresh',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Pete%27s_Tavern_(51708610272).jpg',
      cropped: true,
    },
    date: 'Tue, Dec 22',
    time: '6:30 PM',
    host: 'Kai',
    going: 'KAB',
  },
  snowday: {
    title: 'Snow day',
    kind: 'place',
    venue: 'Tompkins Square Park',
    address: 'E 10th St, New York',
    photo: '/home/ticket-snow.jpg',
    credit: {
      author: 'Eden, Janine and Jim',
      license: 'CC BY 4.0',
      pageUrl:
        'https://commons.wikimedia.org/wiki/File:Tompkins_Square_Winter_Wonderland_(55009105870).jpg',
      cropped: true,
    },
    date: 'Sun, Dec 20',
    time: '1:00 PM',
    host: 'Jay',
    going: 'JLSKB',
  },
  market: {
    title: 'Holiday market',
    kind: 'place',
    venue: 'Union Square',
    address: 'E 17th St, New York',
    photo: '/home/ticket-market.jpg',
    credit: {
      author: 'Eden, Janine and Jim',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Union_Square_Distance_(50014229868).jpg',
      cropped: true,
    },
    date: 'Wed, Dec 23',
    time: '6:00 PM',
    host: 'Sam',
    going: 'SMLAJKB',
  },
} as const satisfies Record<string, Sample>;

export type TicketId = keyof typeof TICKETS;

/** The ticket a plan turns into once its place is set, as its share screen draws it. */
export function HomeTicket({
  id,
  width,
  colors,
}: {
  id: TicketId;
  /** In px; the ticket keeps the share screen's proportions. */
  width: number;
  colors: Record<string, string>;
}) {
  const sample: Sample = TICKETS[id];
  const u = width / 390;
  const invitation: Invitation = {
    locale: 'en',
    title: sample.title,
    host: sample.host,
    url: '',
    code: 'W2M-A8K3-MX2P',
    kind: sample.kind,
    when: { startsAt: '', date: sample.date, time: sample.time },
    venue: { name: sample.venue, address: sample.address, photoUrl: sample.photo },
    going: [...sample.going].map((initial) => ({
      initial,
      color: Object.entries(colors).find(([name]) => name[0] === initial)?.[1] ?? '#666b73',
    })),
    issued: '',
  };
  return (
    <div
      className="home-ticket"
      aria-hidden="true"
      style={{ width, borderRadius: 34 * u, padding: `${26 * u}px ${18 * u}px ${18 * u}px` }}
    >
      <TicketBackdrop photo={sample.photo} />
      <div style={{ position: 'relative', marginBottom: 20 * u }}>
        <BigWord invitation={invitation} size={88 * u} />
      </div>
      <div style={{ position: 'relative' }}>
        <Ticket invitation={invitation} u={u} photo={sample.photo} cat={catLogo.src} live />
      </div>
    </div>
  );
}
