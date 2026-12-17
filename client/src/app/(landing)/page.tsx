import { loadCatalog } from '@/features/blog/lib/source';
import { homeCities } from '@/features/landing/lib/home-cities';
import { CityTiles } from '@/features/landing/ui/city-tiles';
import { HomeView } from '@/features/landing/ui/home-view';
import { OpeningIntro } from '@/features/portal/ui/opening-intro';

export default async function LandingPage() {
  const cities = homeCities(await loadCatalog());
  return (
    <>
      <OpeningIntro />
      <HomeView>
        <CityTiles cities={cities} />
      </HomeView>
    </>
  );
}
