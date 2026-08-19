/**
 * Cross-origin request detection for CSRF defense on routes that cannot use
 * the /api/v1 JSON-only content-type guard (e.g. the HTML form POST to
 * /api/login and /api/logout).
 *
 * A request is treated as cross-origin when EITHER:
 *  - the `Origin` header is present and its host matches none of the hosts we
 *    consider "ours" (see below; browsers always attach `Origin` to
 *    cross-site POSTs), OR
 *  - the `Sec-Fetch-Site` header is present and is `cross-site` (a modern
 *    browser signal the client cannot forge from a cross-site page).
 *
 * "Our" hosts are: the request URL's own host, the `x-forwarded-host` header
 * (first value if comma-separated), and the host of APP_URL. Behind a reverse
 * proxy (Railway) the Node server sees the internal host in request.url, not
 * the public one the browser put in `Origin`, so comparing against request.url
 * alone rejects every legitimate browser login. `x-forwarded-host` carries the
 * original public host. Trusting it is not a CSRF hole: a cross-site form post
 * from a victim's browser cannot set that header (or any header), and this
 * guard only defends against browser CSRF — direct clients (curl, no Origin)
 * are allowed through anyway.
 *
 * Same-origin form posts pass. Requests with neither header (non-browser
 * clients, curl) are allowed through — they cannot mount a browser CSRF and
 * are still subject to rate limiting and authentication.
 */
export function isCrossOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      // Malformed Origin header — treat as hostile.
      return true;
    }

    const allowedHosts = new Set<string>([new URL(request.url).host]);

    const forwardedHost = request.headers.get("x-forwarded-host");
    if (forwardedHost) {
      // Proxies may append hops as a comma-separated list; the first entry is
      // the host the client originally requested.
      const first = forwardedHost.split(",")[0].trim();
      if (first) {
        allowedHosts.add(first);
      }
    }

    const appUrl = process.env.APP_URL;
    if (appUrl) {
      try {
        allowedHosts.add(new URL(appUrl).host);
      } catch {
        // Unparseable APP_URL — just don't add it as an allowed host.
      }
    }

    if (!allowedHosts.has(originHost)) {
      return true;
    }
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite.toLowerCase() === "cross-site") {
    return true;
  }

  return false;
}
