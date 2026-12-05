const REGION_NAMES = new Intl.DisplayNames(['en'], { type: 'region' });

/** The English name of a country, such as "Japan" for JP, or the code when it is unknown. */
export function countryName(code: string): string {
  try {
    return REGION_NAMES.of(code) ?? code;
  } catch {
    return code;
  }
}

export interface CountryOption {
  code: string;
  name: string;
}

/** Countries whose name has a word starting with the query, or whose code is the query. */
export function searchCountries(choices: readonly string[], query: string): CountryOption[] {
  const typed = query.trim().toLowerCase();
  if (!typed) return [];
  return choices
    .map((code) => ({ code, name: countryName(code) }))
    .filter(({ code, name }) => {
      const words = ` ${name.toLowerCase().replace(/-/g, ' ')}`;
      return code.toLowerCase() === typed || words.includes(` ${typed}`);
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
