import log from 'loglevel';
import guardNearestRequests from './nearestGuard';

const QUERY_API = 'http://query.test/query';

/**
 * @param {string} zoom - the value of zoom_level in the address
 * @returns {{ url: string }} the request of the map core for the nearest tree
 */
function nearestRequest(zoom) {
  return {
    url: `${QUERY_API}/gis/location/nearest?zoom_level=${zoom}&lat=-3.37&lng=36.68`,
  };
}

/**
 * A map core with a fake requester. Its request function answers with
 * `request`.
 * @param {(config: { url: string }) => Promise<unknown>} request
 */
function fakeMap(request) {
  return { requester: { request: jest.fn(request) } };
}

describe('guardNearestRequests', () => {
  it.each(['2.4', '15.999', '-1', '', 'NaN'])(
    'sends no nearest request with zoom_level=%p and answers null',
    async (zoom) => {
      const map = fakeMap(() => Promise.resolve({ nearest: null }));
      const { request } = map.requester;
      guardNearestRequests(map);
      await expect(map.requester.request(nearestRequest(zoom))).resolves.toBe(
        null,
      );
      expect(request).not.toHaveBeenCalled();
    },
  );

  it.each(['0', '2', '16'])(
    'sends the nearest request with zoom_level=%p and gives its answer',
    async (zoom) => {
      const answer = { nearest: { type: 'Point', coordinates: [37, -1] } };
      const map = fakeMap(() => Promise.resolve(answer));
      const { request } = map.requester;
      guardNearestRequests(map);
      await expect(map.requester.request(nearestRequest(zoom))).resolves.toBe(
        answer,
      );
      expect(request).toHaveBeenCalledWith(nearestRequest(zoom));
    },
  );

  it('answers null when a nearest request fails', async () => {
    const map = fakeMap(() => Promise.reject(new Error('timeout of 0ms')));
    guardNearestRequests(map);
    await expect(map.requester.request(nearestRequest('11'))).resolves.toBe(
      null,
    );
  });

  it('answers null for a nearest answer that comes after a later nearest request', async () => {
    /** @type {((answer: unknown) => void)[]} */
    const answers = [];
    const map = fakeMap(
      () =>
        new Promise((resolve) => {
          answers.push(resolve);
        }),
    );
    guardNearestRequests(map);
    const first = map.requester.request(nearestRequest('11'));
    const second = map.requester.request(nearestRequest('12'));
    answers[1]({ nearest: null });
    answers[0]({ nearest: { type: 'Point', coordinates: [37, -1] } });
    await expect(first).resolves.toBe(null);
    await expect(second).resolves.toEqual({ nearest: null });
  });

  it('changes nothing for the other requests of the map core', async () => {
    const failure = new Error('Request failed with status code 503');
    const map = fakeMap(() => Promise.reject(failure));
    const { request } = map.requester;
    guardNearestRequests(map);
    const config = {
      url: 'http://webmap.test/webmap/trees?clusterRadius=0.05&zoom_level=10.5',
    };
    await expect(map.requester.request(config)).rejects.toBe(failure);
    expect(request).toHaveBeenCalledWith(config);
  });

  it('changes nothing and warns when the map core has no request function', () => {
    const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
    const map = { requester: {} };
    expect(() => guardNearestRequests(map)).not.toThrow();
    expect(map).toEqual({ requester: {} });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
