import log from 'loglevel';

const NEAREST_PATH = '/gis/location/nearest';

/**
 * @param {string | null} text - the value of `zoom_level` in the address
 * @returns {boolean} true for a whole number of 0 or more, the only values
 *   that the Query API accepts (it answers 422 for the others)
 */
function isWholeZoom(text) {
  if (text === null || text.trim() === '') return false;
  const zoom = Number(text);
  return Number.isInteger(zoom) && zoom >= 0;
}

/**
 * Guard the requests of the map core for the nearest tree (the arrow that
 * points to the nearest tree when the map shows no tree).
 *
 * The map core 2.7.4 sends the zoom of the map as it is. During a flight of
 * the map (flyTo) the zoom is a fraction, and the Query API answers 422. The
 * core also does not catch a failed request, so each failure is an unhandled
 * promise rejection in the browser.
 *
 * After this call, a request for the nearest tree:
 * - with a zoom that is not a whole number is not sent: the core gets `null`
 *   ("no nearest tree") and hides the arrow. The flight ends at a whole zoom,
 *   and the core checks the arrow again at that move end. The skip cancels no
 *   open request of the core.
 * - that fails (any status, or a time-out) gives `null` and a warning in the
 *   log.
 * - whose answer comes after a later nearest request (sent or skipped) gives
 *   `null`, so an old answer cannot show the arrow again. (For 2 requests
 *   that it sends, the core does the same: each request cancels the request
 *   before it.)
 * The other requests of the core do not change. The zoom is not rounded: a
 * rounded zoom would turn each skipped request into a real query.
 *
 * It wraps `requester.request` of the core, a member that the core does not
 * document. The core version is pinned in package.json, and
 * nearestGuard.contract.test.js checks this contract. When the core has no
 * such function, this call changes nothing and writes a warning.
 *
 * @param {any} map - the map core instance (treetracker-web-map-core)
 */
export default function guardNearestRequests(map) {
  const { requester } = map;
  if (typeof requester?.request !== 'function') {
    log.warn('the map core has no requester: nearest requests not guarded');
    return;
  }
  const request = requester.request.bind(requester);
  // The number of the last nearest request, sent or skipped.
  let lastNearest = 0;
  requester.request = (/** @type {{ url: string }} */ config) => {
    const url = new URL(config.url, window.location.href);
    if (!url.pathname.endsWith(NEAREST_PATH)) return request(config);
    lastNearest += 1;
    const number = lastNearest;
    if (!isWholeZoom(url.searchParams.get('zoom_level'))) {
      return Promise.resolve(null);
    }
    return request(config).then(
      (/** @type {unknown} */ answer) =>
        number === lastNearest ? answer : null,
      (/** @type {unknown} */ error) => {
        log.warn('the nearest tree request failed:', error);
        return null;
      },
    );
  };
}
