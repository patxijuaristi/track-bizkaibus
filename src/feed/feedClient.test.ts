import { createFeedClient } from './feedClient';

const EMPTY_FEED =
  '<Siri><ServiceDelivery><VehicleMonitoringDelivery></VehicleMonitoringDelivery></ServiceDelivery></Siri>';

const reply = (status: number, body = '', etag: string | null = null) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: () => etag },
  text: async () => body,
});

const originalFetch = global.fetch;
const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  global.fetch = originalFetch;
});

const sentHeaders = (call: number) => fetchMock.mock.calls[call][1].headers;

it('sends the ETag and reuses the previous result on 304', async () => {
  fetchMock.mockResolvedValueOnce(reply(200, EMPTY_FEED, '"abc"'));
  fetchMock.mockResolvedValueOnce(reply(304));
  const load = createFeedClient();

  const first = await load();
  const second = await load();

  expect(sentHeaders(0)).toEqual({});
  expect(sentHeaders(1)).toEqual({ 'If-None-Match': '"abc"' });
  expect(second).toBe(first);
});

it('fails on an HTTP error', async () => {
  fetchMock.mockResolvedValueOnce(reply(503));
  await expect(createFeedClient()()).rejects.toThrow('503');
});

it('does not keep the ETag of a feed it could not read', async () => {
  fetchMock.mockResolvedValueOnce(reply(200, 'broken', '"bad"'));
  fetchMock.mockResolvedValueOnce(reply(200, EMPTY_FEED, '"good"'));
  const load = createFeedClient();

  await expect(load()).rejects.toThrow();
  await load();

  expect(sentHeaders(1)).toEqual({});
});
