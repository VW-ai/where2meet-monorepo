/**
 * Affiliate picks shown under a blog post, keyed by the post's slug.
 *
 * `target` is the partner page an offer points at. `href` is the tracked link the partner's
 * dashboard builds from that target once Where2Meet is approved, and stays `null` until then:
 * an offer without one is not shown.
 */
export type Partner = 'fever' | 'viator' | 'getyourguide' | 'amazon';

export interface Offer {
  partner: Partner;
  title: string;
  blurb: string;
  target: string;
  href: string | null;
}

export const PARTNER_NAMES: Record<Partner, string> = {
  fever: 'Fever',
  viator: 'Viator',
  getyourguide: 'GetYourGuide',
  amazon: 'Amazon',
};

const VIATOR_PID = 'P00335248';

/** Where2Meet's Viator tracked link to New York City, tagged with the post that sent the click. */
function viator(post: string): string {
  return `https://www.viator.com/New-York-City/d687?pid=${VIATOR_PID}&mcid=42383&medium=link&campaign=${post}`;
}

const GETYOURGUIDE_PARTNER_ID = 'Q0K8MNV';
const GETYOURGUIDE_FOOD = 'https://www.getyourguide.com/new-york-city-l59/food-drinks-tc103/';

/** Where2Meet's GetYourGuide tracked link to `page`, in the form its link builder makes. */
function getYourGuide(page: string, post: string): string {
  return `${page}?partner_id=${GETYOURGUIDE_PARTNER_ID}&utm_medium=online_publisher&cmp=${post}`;
}

const OFFERS: Record<string, readonly Offer[]> = {
  'basketball-courts-near-me-free-indoor-nyc': [
    {
      partner: 'amazon',
      title: 'An indoor basketball for the rec center',
      blurb: 'Bring your own ball when the gym runs short on a busy evening.',
      target: 'https://www.amazon.com/s?k=indoor+basketball',
      href: null,
    },
  ],
  'where-to-study-with-friends-new-york': [
    {
      partner: 'amazon',
      title: 'Noise-cancelling earbuds for a busy cafe',
      blurb: 'For the cafes on this list that get loud in the afternoon.',
      target: 'https://www.amazon.com/s?k=noise+cancelling+earbuds',
      href: null,
    },
  ],
  'how-to-pick-a-date-spot': [
    {
      partner: 'fever',
      title: 'Candlelight concerts in New York',
      blurb: 'A string quartet by candlelight, booked ahead, for a date that is more than dinner.',
      target: 'https://feverup.com/en/new-york/candlelight',
      href: null,
    },
    {
      partner: 'viator',
      title: 'Evening tours and cruises in New York',
      blurb: 'A sunset cruise or a night tour when you want to plan something the day of.',
      target: 'https://www.viator.com/New-York-City/d687',
      href: viator('how-to-pick-a-date-spot'),
    },
  ],
  'how-to-pick-a-restaurant-for-a-group-dinner': [
    {
      partner: 'getyourguide',
      title: 'Food tours in New York',
      blurb: 'A guided tasting walk works when the group cannot agree on one restaurant.',
      target: GETYOURGUIDE_FOOD,
      href: getYourGuide(GETYOURGUIDE_FOOD, 'how-to-pick-a-restaurant-for-a-group-dinner'),
    },
  ],
  'where-to-celebrate-birthday-new-york': [
    {
      partner: 'fever',
      title: 'Birthday experiences on Fever',
      blurb: 'Concerts, immersive shows and pop-ups you can book as a group.',
      target: 'https://feverup.com/en/new-york',
      href: null,
    },
    {
      partner: 'viator',
      title: 'Group activities in New York',
      blurb: 'Cruises, tastings and tours that take a whole party.',
      target: 'https://www.viator.com/New-York-City/d687',
      href: viator('where-to-celebrate-birthday-new-york'),
    },
  ],
};

/** The offers for the post with `slug` that have a tracked link, in order. */
export function offersFor(slug: string, offers = OFFERS): (Offer & { href: string })[] {
  return (offers[slug] ?? []).filter((offer): offer is Offer & { href: string } => !!offer.href);
}
