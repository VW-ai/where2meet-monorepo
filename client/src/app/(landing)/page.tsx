import { loadCatalog } from '@/features/blog/lib/source';
import { homeCities } from '@/features/landing/lib/home-cities';
import { CityTiles } from '@/features/landing/ui/city-tiles';
import { HomeView } from '@/features/landing/ui/home-view';
import { OpeningIntro } from '@/features/portal/ui/opening-intro';

export default async function LandingPage({
  searchParams,
}: {
  searchParams?: Promise<{ look?: string }>;
} = {}) {
  /* Design preview only: /?look=night or /?look=snow. */
  const look = (await searchParams)?.look;
  const cities = homeCities(await loadCatalog());
  return (
    <>
      <OpeningIntro />
      <HomeView look={look === 'snow' || look === 'night' ? look : null}>
        <CityTiles cities={cities} />
      </HomeView>
    </>
  );
}
