import { DIVE_PATH, GAME_NAME } from '@/features/nyc-dive/model/dive';
import { diveOgImage } from '@/features/nyc-dive/ui/og-card';

export const alt = `${GAME_NAME}: name a place anywhere in the world few others will`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OffTheMapOpengraphImage() {
  return diveOgImage({
    headline: 'Seven questions a day. Name places around the world few others will.',
    path: DIVE_PATH,
  });
}
