import { loadCatalog } from '@/features/blog/lib/source';
import { homeCities } from '@/features/landing/lib/home-cities';
import { isChristmas } from '@/features/landing/model/season';
import { CityTiles } from '@/features/landing/ui/city-tiles';
import { HomeView } from '@/features/landing/ui/home-view';
import { OpeningIntro } from '@/features/portal/ui/opening-intro';

/** Rebuilt hourly, so the holiday look comes and goes without a deploy. */
export const revalidate = 3600;

export default async function LandingPage() {
  const cities = homeCities(await loadCatalog());
  return (
    <>
      <OpeningIntro />
      <HomeView christmas={isChristmas(new Date())}>
        <CityTiles cities={cities} />
      </HomeView>
    </>
  );
}
