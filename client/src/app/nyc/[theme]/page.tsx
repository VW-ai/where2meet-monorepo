import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StructuredData } from '@/components/seo/structured-data';
import { loadMapPlaces } from '@/features/nyc-map/lib/community-places';
import { loadEventFeed } from '@/features/nyc-map/lib/free-events';
import { themeItemList } from '@/features/nyc-map/lib/json-ld';
import { loadLiveTheme, loadLiveThemes } from '@/features/nyc-map/lib/source';
import { themePath } from '@/features/nyc-map/model/themes';
import { ThemeMap } from '@/features/nyc-map/ui/theme-map';
import { createMetadata } from '@/lib/seo/metadata';

type Params = Promise<{ theme: string }>;

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await loadLiveThemes()).map((theme) => ({ theme: theme.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const theme = await loadLiveTheme((await params).theme);
  if (!theme) return {};
  return createMetadata({
    title: theme.title,
    description: theme.description,
    canonical: themePath(theme),
  });
}

export default async function NycThemePage({ params }: { params: Params }) {
  const theme = await loadLiveTheme((await params).theme);
  if (!theme) notFound();
  const themes = (await loadLiveThemes()).map(({ slug, name }) => ({ slug, name }));
  // An event theme's JSON-LD is one Event per listed event, in its List drawer.
  const feed = theme.events ? await loadEventFeed(theme.events) : null;
  // Visitor suggestions show on the map but stay out of the JSON-LD, which vouches only for ours.
  const places = theme.events ? [] : await loadMapPlaces(theme);
  return (
    <>
      {!feed && <StructuredData data={themeItemList(theme)} />}
      <ThemeMap theme={theme} themes={themes} places={places} feed={feed} />
    </>
  );
}
