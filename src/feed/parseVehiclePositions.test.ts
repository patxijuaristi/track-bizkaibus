import { FeedFormatError, lineFromTripId, parseVehiclePositions } from './parseVehiclePositions';

type Fields = { trip?: string; lat?: string; lon?: string; time?: string; id?: string; stop?: string };

const activity = ({
  trip = 'trp_A3411_805_OP9LNBNV_55800_O9LBV3411_341101_11',
  lat = '43.35046',
  lon = '-3.0095503',
  time = '2026-12-24T16:12:19+01:00',
  id = '0111',
  stop = '4152',
}: Fields = {}) =>
  `<VehicleActivity><RecordedAtTime>${time}</RecordedAtTime><MonitoredVehicleJourney><VehicleLocation><Longitude>${lon}</Longitude><Latitude>${lat}</Latitude></VehicleLocation><LocationRecordedAtTime>${time}</LocationRecordedAtTime><VehicleJourneyRef>${trip}</VehicleJourneyRef><VehicleRef>${id}</VehicleRef><MonitoredCall><StopPointRef>${stop}</StopPointRef><VisitNumber>13</VisitNumber><ArrivalStatus>arrived</ArrivalStatus></MonitoredCall></MonitoredVehicleJourney></VehicleActivity>`;

const feed = (...activities: string[]) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Siri xmlns="http://www.siri.org.uk/siri"><ServiceDelivery><VehicleMonitoringDelivery>${activities.join('')}</VehicleMonitoringDelivery></ServiceDelivery></Siri>`;

describe('lineFromTripId', () => {
  it('uses the code after trp_, not a line named later in the id', () => {
    expect(lineFromTripId('trp_A3414_809_OP9LNBNV_60000_O9LBV3411_341110_11')).toBe('A3414');
  });

  it('returns null for an unknown format', () => {
    expect(lineFromTripId('3414_809')).toBeNull();
  });
});

describe('parseVehiclePositions', () => {
  it('reads a feed with a single bus', () => {
    expect(parseVehiclePositions(feed(activity()))).toEqual({
      buses: [
        {
          id: '0111',
          line: 'A3411',
          tripId: 'trp_A3411_805_OP9LNBNV_55800_O9LBV3411_341101_11',
          latitude: 43.35046,
          longitude: -3.0095503,
          recordedAt: new Date('2026-12-24T15:12:19Z'),
          nextStopId: 4152,
        },
      ],
      skipped: 0,
    });
  });

  it.each([
    ['trip', { trip: 'other' }],
    ['latitude', { lat: '' }],
    ['time', { time: 'yesterday' }],
    ['id', { id: '' }],
    ['position at 0,0', { lat: '0.0', lon: '0.0' }],
  ])('skips a bus with an invalid %s and keeps the rest', (_, fields) => {
    const result = parseVehiclePositions(feed(activity(), activity(fields)));
    expect(result.buses).toHaveLength(1);
    expect(result.skipped).toBe(1);
  });

  it('keeps a bus whose next stop is missing', () => {
    const { buses } = parseVehiclePositions(feed(activity({ stop: '' })));
    expect(buses[0].nextStopId).toBeNull();
  });

  it('accepts a feed without buses', () => {
    expect(parseVehiclePositions(feed())).toEqual({ buses: [], skipped: 0 });
  });

  it('fails when no entry can be read', () => {
    expect(() => parseVehiclePositions(feed(activity({ trip: 'other' })))).toThrow(FeedFormatError);
  });

  it.each(['', 'not xml', '<html><body>Error</body></html>'])('rejects %j', (text) => {
    expect(() => parseVehiclePositions(text)).toThrow(FeedFormatError);
  });
});
