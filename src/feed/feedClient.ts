import { parseVehiclePositions, type VehiclePositions } from './parseVehiclePositions';

export const FEED_URL =
  'https://ctb-siri.s3.eu-south-2.amazonaws.com/bizkaibus-vehicle-positions.xml';

const TIMEOUT_MS = 15_000;

/**
 * Returns a function that loads the current positions. The feed is only
 * downloaded again when it has changed (ETag); otherwise the previous result
 * is returned.
 */
export function createFeedClient(url: string = FEED_URL) {
  let etag: string | null = null;
  let latest: VehiclePositions | null = null;

  return async function loadPositions(): Promise<VehiclePositions> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        cache: 'no-store',
        headers: etag && latest ? { 'If-None-Match': etag } : {},
        signal: controller.signal,
      });
      if (response.status === 304 && latest) return latest;
      if (!response.ok) throw new Error(`The feed answered with HTTP ${response.status}`);

      const positions = parseVehiclePositions(await response.text());
      latest = positions;
      etag = response.headers.get('etag');
      return positions;
    } finally {
      clearTimeout(timer);
    }
  };
}
