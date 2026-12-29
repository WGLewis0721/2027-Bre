// Serves the For Bre page from the 2027-Bre GitHub repository.
// Every push to BRANCH goes live within a couple of minutes: the page is
// fetched from GitHub and kept in Cloudflare's cache for a short while.

const REPO = "WGLewis0721/2027-Bre";

const TYPES = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  woff2: "font/woff2",
  txt: "text/plain; charset=utf-8",
};

// Files in the repository that are not part of the page.
const PRIVATE = /^\/(worker|scripts|\.github)\/|^\/(index\.template\.html|README\.md|wrangler\.jsonc|\.gitignore)$/;

// Seconds Cloudflare keeps a copy before asking GitHub again.
const EDGE_TTL = { html: 60, txt: 60, css: 600, js: 600 };
const DEFAULT_EDGE_TTL = 3600;

const SECURITY = {
  "x-robots-tag": "noindex, nofollow, noarchive",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "content-security-policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; " +
    "font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

function notFound() {
  return new Response("Nothing here. Try the front page.", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", ...SECURITY },
  });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    }
    const url = new URL(request.url);
    let path;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      return notFound();
    }
    if (path.endsWith("/")) path += "index.html";
    const ext = (path.split(".").pop() || "").toLowerCase();
    if (!/^\/[A-Za-z0-9._\-/]+$/.test(path) || path.includes("..") || PRIVATE.test(path) || !TYPES[ext]) {
      return notFound();
    }

    const branch = env.BRANCH || "main";
    const cache = caches.default;
    const key = new Request(`https://bre-2027.cache/${encodeURIComponent(branch)}${path}${url.search}`);
    let stored = await cache.match(key);

    if (!stored) {
      const upstream = await fetch(`https://raw.githubusercontent.com/${REPO}/refs/heads/${branch}${path}`, {
        headers: { "user-agent": "bre-2027-site" },
      });
      if (upstream.status === 404) return notFound();
      if (!upstream.ok) {
        return new Response("One moment. Refresh in a few seconds.", {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "5", ...SECURITY },
        });
      }
      stored = new Response(upstream.body, {
        headers: {
          "content-type": TYPES[ext],
          "cache-control": `public, max-age=${EDGE_TTL[ext] ?? DEFAULT_EDGE_TTL}`,
        },
      });
      ctx.waitUntil(cache.put(key, stored.clone()));
    }

    const headers = new Headers(stored.headers);
    for (const [name, value] of Object.entries(SECURITY)) headers.set(name, value);
    headers.set("cache-control", ext === "html" ? "no-cache" : "public, max-age=3600");
    return new Response(request.method === "HEAD" ? null : stored.body, { status: 200, headers });
  },
};
