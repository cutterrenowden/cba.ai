/**
 * Cross-origin request detection for CSRF defense on routes that cannot use
 * the /api/v1 JSON-only content-type guard (e.g. the HTML form POST to
 * /api/login and /api/logout).
 *
 * A request is treated as cross-origin when EITHER:
 *  - the `Origin` header is present and its host differs from the request's
 *    own host (browsers always attach `Origin` to cross-site POSTs), OR
 *  - the `Sec-Fetch-Site` header is present and is `cross-site` (a modern
 *    browser signal the client cannot forge from a cross-site page).
 *
 * Same-origin form posts (Origin === request host, or Sec-Fetch-Site
 * same-origin/same-site) pass. Requests with neither header (non-browser
 * clients, curl) are allowed through — they cannot mount a browser CSRF and
 * are still subject to rate limiting and authentication.
 */
export function isCrossOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return true;
      }
    } catch {
      // Malformed Origin header — treat as hostile.
      return true;
    }
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite.toLowerCase() === "cross-site") {
    return true;
  }

  return false;
}
