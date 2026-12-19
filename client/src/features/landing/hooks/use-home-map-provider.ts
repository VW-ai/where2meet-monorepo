import { useEffect, useState } from 'react';
import { isMainlandChinaTimeZone } from '@/shared/lib/map-provider';
import { browserTimeZone } from '@/shared/lib/meeting-times';
import type { MapProvider } from '@/shared/types/map';

/**
 * Amap for browsers in mainland China, where Google Maps doesn't load, and the page in Chinese
 * with it. Read after mount: the server render can't know the visitor's time zone.
 */
export function useHomeMapProvider(): MapProvider {
  const [provider, setProvider] = useState<MapProvider>('google');
  useEffect(() => {
    if (isMainlandChinaTimeZone(browserTimeZone())) setProvider('amap');
  }, []);
  return provider;
}
