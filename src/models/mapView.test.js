import log from 'loglevel';
import gotoInitialView from './mapView';

/**
 * @param {(...args: any[]) => any} getInitialView
 * @param {{ mapMinZoom?: number }} [options] - mapMinZoom: the minimum zoom of
 *   the Leaflet map; without it, the map is not mounted
 */
function fakeMap(getInitialView, { mapMinZoom } = {}) {
  return {
    getInitialView: jest.fn(getInitialView),
    gotoView: jest.fn(() => Promise.resolve()),
    // the Leaflet map of the map core, after map.mount()
    ...(mapMinZoom === undefined
      ? {}
      : { map: { getMinZoom: () => mapMinZoom } }),
  };
}

describe('gotoInitialView', () => {
  it('moves the map to the initial view of the map core', async () => {
    const map = fakeMap(() =>
      Promise.resolve({ center: { lat: -3.36, lon: 36.84 }, zoomLevel: 9 }),
    );
    await gotoInitialView(map);
    expect(map.gotoView).toHaveBeenCalledWith(-3.36, 36.84, 9);
  });

  it.each([
    [1, 2],
    [2, 2],
    [9, 9],
  ])(
    'with minZoom 2, moves to zoom level %p as %p',
    async (zoomLevel, expected) => {
      const map = fakeMap(() =>
        Promise.resolve({ center: { lat: -3.36, lon: 36.84 }, zoomLevel }),
      );
      await gotoInitialView(map, { minZoom: 2 });
      expect(map.gotoView).toHaveBeenCalledWith(-3.36, 36.84, expected);
    },
  );

  // Leaflet flyTo() does not keep the zoom inside the limits of the map. On a
  // phone, the view of trees that are far apart can have zoom level 1. That is
  // below the minimum zoom of the map and of its tree layer (2), so the map
  // shows no tree.
  it.each([
    [1, 2],
    [2, 2],
    [9, 9],
  ])(
    'with the minimum zoom 2 of the map, moves to zoom level %p as %p',
    async (zoomLevel, expected) => {
      const map = fakeMap(
        () =>
          Promise.resolve({ center: { lat: -3.36, lon: 36.84 }, zoomLevel }),
        { mapMinZoom: 2 },
      );
      await gotoInitialView(map);
      expect(map.gotoView).toHaveBeenCalledWith(-3.36, 36.84, expected);
    },
  );

  it('uses minZoom when it is higher than the minimum zoom of the map', async () => {
    const map = fakeMap(
      () =>
        Promise.resolve({ center: { lat: -3.36, lon: 36.84 }, zoomLevel: 1 }),
      { mapMinZoom: 2 },
    );
    await gotoInitialView(map, { minZoom: 3 });
    expect(map.gotoView).toHaveBeenCalledWith(-3.36, 36.84, 3);
  });

  // The map core 2.7.4 uses one canceller for all its requests. When its
  // request for the nearest tree starts while the request of
  // getInitialView() is still open, it cancels that request, and
  // getInitialView() fails on the empty answer.
  const cancelled = () =>
    new TypeError("Cannot read properties of null (reading 'data')");

  it('asks the map core again when the first request was cancelled', async () => {
    const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
    const map = fakeMap(jest.fn());
    map.getInitialView
      .mockRejectedValueOnce(cancelled())
      .mockResolvedValueOnce({
        center: { lat: -3.36, lon: 36.84 },
        zoomLevel: 9,
      });

    await gotoInitialView(map);

    expect(map.getInitialView).toHaveBeenCalledTimes(2);
    expect(map.gotoView).toHaveBeenCalledWith(-3.36, 36.84, 9);
    warn.mockRestore();
  });

  it('asks the map core again only one time', async () => {
    const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
    const map = fakeMap(() => Promise.reject(cancelled()));

    await expect(gotoInitialView(map)).resolves.toBeUndefined();

    expect(map.getInitialView).toHaveBeenCalledTimes(2);
    expect(map.gotoView).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it.each([
    ['the webmap API has no tree', new Error('Can not find any data')],
    [
      'the webmap API request fails',
      new Error('Request failed with status code 503'),
    ],
  ])('does not ask the map core again when %s', async (_case, error) => {
    const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
    const map = fakeMap(() => Promise.reject(error));

    await gotoInitialView(map);

    expect(map.getInitialView).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  // The errors that the map core 2.7.4 gives on the planter, wallet and
  // organization pages (issue #1874).
  it.each([
    ['the webmap API has no tree', new Error('Can not find any data')],
    [
      'the webmap API request fails',
      new Error('Request failed with status code 503'),
    ],
    [
      'the filter has no field that the map core knows',
      new TypeError("Cannot read properties of undefined (reading 'center')"),
    ],
  ])('keeps the current view when %s', async (_case, error) => {
    const warn = jest.spyOn(log, 'warn').mockImplementation(() => {});
    const map = fakeMap(() => Promise.reject(error));
    await expect(gotoInitialView(map)).resolves.toBeUndefined();
    expect(map.gotoView).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.any(String), error);
    warn.mockRestore();
  });
});
