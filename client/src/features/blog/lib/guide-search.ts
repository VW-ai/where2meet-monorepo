export interface Guide {
  href: string;
  title: string;
  area: string;
  terms: string;
}

export const CITY_ABBREVIATIONS = new Map([
  ['New York', 'NYC'],
  ['San Francisco', 'SF'],
  ['Los Angeles', 'LA'],
]);

const cityForCode = new Map(
  [...CITY_ABBREVIATIONS].map(([name, code]) => [code.toLowerCase(), name])
);

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[.’']/g, '');
}

export function findGuides(guides: Guide[], query: string) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return guides.filter(({ title, area, terms }) => {
    const text = normalize([title, area, terms].join(' '));
    // Treat "LA" as a city, even though it occurs in words like "places".
    // A literal place name such as “La Sala” can still win outside Los Angeles.
    if (words.length > 1 && text.includes(words.join(' '))) return true;
    const city = area.split(', ').at(-1);
    return words.every((word) => {
      const requested = cityForCode.get(word);
      return requested ? requested === city : text.includes(word);
    });
  });
}
