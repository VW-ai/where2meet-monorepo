import { GAME_NAME, NYC_DIVE_PATH } from '@/features/nyc-dive/model/dive';
import { diveOgImage } from '@/features/nyc-dive/ui/og-card';

export const alt = `${GAME_NAME}: name a New York City place few others will`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function NycDiveOpengraphImage() {
  return diveOgImage({
    headline: 'Seven questions a day. Name NYC places few others will.',
    path: NYC_DIVE_PATH,
  });
}
