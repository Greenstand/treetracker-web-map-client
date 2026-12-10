/*
 * The contract between guardNearestRequests() and the map core
 * (treetracker-web-map-core 2.7.4, pinned in package.json). The guard wraps
 * `requester.request` of the core, a member that the core does not document.
 * When a new core changes it, these tests fail.
 *
 * The core needs a mounted Leaflet map for its arrow check. The tests give it
 * small fakes for the parts that the check reads (the Leaflet map, the grid
 * layer and the arrow), and a fake for the request function of the core
 * requester, so no request leaves the test.
 */
import { Map as MapCore } from 'treetracker-web-map-core';
import guardNearestRequests from './nearestGuard';

const QUERY_API = 'http://query.test/query';

/**
 * A map core with no tree in its view, at `zoom`. Its requester answers each
 * request with `request`.
 * @param {number} zoom
 * @param {(config: { url: string }) => Promise<unknown>} request
 */
function coreWithNoTreeInView(zoom, request) {
  const core = new MapCore({ queryApiServerUrl: QUERY_API, filters: {} });
  core.requester.request = jest.fn(request);
  core.map = {
    getCenter: () => ({ lat: -3.37, lng: 36.68 }),
    getZoom: () => zoom,
    getBounds: () => ({ contains: () => true }),
  };
  core.layerUtfGrid = { hasMarkerInCurrentView: () => false };
  core.nearestTreeArrow = { showArrow: jest.fn(), hideArrow: jest.fn() };
  return core;
}

/**
 * Runs the arrow check of the map core: the step that the core runs after
 * each move end and each load of the tree tiles.
 * @param {any} core
 * @returns {Promise<void>}
 */
function checkArrow(core) {
  // eslint-disable-next-line no-underscore-dangle -- the private method of the core that sends the nearest request; the contract under test
  return core._checkArrow();
}

describe('the map core 2.7.4', () => {
  it('asks its requester for the nearest tree with the zoom of the map as it is', async () => {
    const core = coreWithNoTreeInView(2.4, () =>
      Promise.resolve({ nearest: null }),
    );
    await checkArrow(core);
    expect(core.requester.request).toHaveBeenCalledTimes(1);
    expect(core.requester.request).toHaveBeenCalledWith({
      url: `${QUERY_API}/gis/location/nearest?zoom_level=2.4&lat=-3.37&lng=36.68`,
    });
  });
});

describe('the map core 2.7.4 with guardNearestRequests()', () => {
  it('sends no nearest request at a fractional zoom, and hides the arrow', async () => {
    const core = coreWithNoTreeInView(2.4, () =>
      Promise.reject(new Error('Request failed with status code 422')),
    );
    const { request } = core.requester;
    guardNearestRequests(core);
    await expect(checkArrow(core)).resolves.toBeUndefined();
    expect(request).not.toHaveBeenCalled();
    expect(core.nearestTreeArrow.hideArrow).toHaveBeenCalledTimes(1);
  });

  it('hides the arrow when a nearest request at a whole zoom fails', async () => {
    const core = coreWithNoTreeInView(11, () =>
      Promise.reject(new Error('Request failed with status code 500')),
    );
    const { request } = core.requester;
    guardNearestRequests(core);
    await expect(checkArrow(core)).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledTimes(1);
    expect(core.nearestTreeArrow.hideArrow).toHaveBeenCalledTimes(1);
  });

  it('shows no arrow from an older nearest answer that comes after a skip', async () => {
    /** @type {(answer: unknown) => void} */
    let answerFirstRequest = () => {};
    const core = coreWithNoTreeInView(
      11,
      () =>
        new Promise((resolve) => {
          answerFirstRequest = resolve;
        }),
    );
    // The nearest tree is outside the view, so an answer would show the arrow.
    core.map.getBounds = () => ({ contains: () => false });
    guardNearestRequests(core);
    const firstCheck = checkArrow(core);
    // A flight starts before the answer comes.
    core.map.getZoom = () => 12.6;
    await checkArrow(core);
    answerFirstRequest({
      nearest: { type: 'Point', coordinates: [37.0, -1.0] },
    });
    await firstCheck;
    expect(core.nearestTreeArrow.showArrow).not.toHaveBeenCalled();
    expect(core.nearestTreeArrow.hideArrow).toHaveBeenCalledTimes(2);
  });
});
