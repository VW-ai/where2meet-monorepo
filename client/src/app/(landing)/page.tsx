import { loadCatalog } from '@/features/blog/lib/source';
import { NewYorkStories, newYorkStories } from '@/features/blog/ui/new-york-stories';
import { homeCities } from '@/features/landing/lib/home-cities';
import { CityTiles } from '@/features/landing/ui/city-tiles';
import { LandingView } from '@/features/landing/ui/landing-view';
import { OpeningIntro } from '@/features/portal/ui/opening-intro';

export default async function LandingPage() {
  const catalog = await loadCatalog();
  const cities = homeCities(catalog);
  return (
    <>
      <OpeningIntro />
      <LandingView>
        <NewYorkStories stories={newYorkStories(catalog.posts)} home />
        <CityTiles cities={cities} />
      </LandingView>
    </>
  );
}
