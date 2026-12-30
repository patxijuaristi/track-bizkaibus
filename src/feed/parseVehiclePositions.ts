import { XMLParser } from 'fast-xml-parser';

export type Bus = {
  id: string;
  line: string;
  tripId: string;
  latitude: number;
  longitude: number;
  recordedAt: Date;
  /** Stop where the bus is or that it is heading to, if known. */
  nextStopId: number | null;
};

export type VehiclePositions = {
  buses: Bus[];
  /** Entries dropped because a field was missing or malformed. */
  skipped: number;
};

export class FeedFormatError extends Error {
  name = 'FeedFormatError';
}

type RawActivity = {
  MonitoredVehicleJourney?: {
    VehicleLocation?: { Longitude?: string; Latitude?: string };
    LocationRecordedAtTime?: string;
    VehicleJourneyRef?: string;
    VehicleRef?: string;
    MonitoredCall?: { StopPointRef?: string };
  };
};

const parser = new XMLParser({
  parseTagValue: false,
  isArray: (name) => name === 'VehicleActivity',
});

/**
 * Trip ids look like `trp_A3414_809_OP9LNBNV_60000_O9LBV3411_341110_11`.
 * The line is the code after `trp_`; later parts can name a different line.
 */
export function lineFromTripId(tripId: string): string | null {
  return /^trp_([A-Z]\d+)_/.exec(tripId)?.[1] ?? null;
}

function toBus(activity: RawActivity): Bus | null {
  const journey = activity.MonitoredVehicleJourney;
  const id = journey?.VehicleRef;
  const tripId = journey?.VehicleJourneyRef;
  const line = tripId ? lineFromTripId(tripId) : null;
  const latitude = parseFloat(journey?.VehicleLocation?.Latitude ?? '');
  const longitude = parseFloat(journey?.VehicleLocation?.Longitude ?? '');
  const recordedAt = new Date(journey?.LocationRecordedAtTime ?? '');

  if (!id || !tripId || !line || Number.isNaN(recordedAt.getTime())) return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  // A bus without a GPS fix may be reported at 0,0.
  if (latitude === 0 && longitude === 0) return null;

  const stop = parseInt(journey?.MonitoredCall?.StopPointRef ?? '', 10);
  const nextStopId = Number.isNaN(stop) ? null : stop;

  return { id, line, tripId, latitude, longitude, recordedAt, nextStopId };
}

export function parseVehiclePositions(xml: string): VehiclePositions {
  let root;
  try {
    root = parser.parse(xml);
  } catch {
    throw new FeedFormatError('The feed is not valid XML');
  }

  const delivery = root?.Siri?.ServiceDelivery?.VehicleMonitoringDelivery;
  if (delivery === undefined) {
    throw new FeedFormatError('The feed has no VehicleMonitoringDelivery');
  }

  const activities: RawActivity[] = delivery.VehicleActivity ?? [];
  const buses = activities.map(toBus).filter((bus) => bus !== null);
  // Otherwise a format change would look the same as "no buses running".
  if (activities.length > 0 && buses.length === 0) {
    throw new FeedFormatError('No entry in the feed could be read');
  }
  return { buses, skipped: activities.length - buses.length };
}
