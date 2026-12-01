const raw = process.env.CORS_ORIGINS;

// Exact-match allowlist of dashboard origins, e.g. "http://localhost:5173,https://app.example.com".
const allowedOrigins = (raw ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

if (allowedOrigins.length === 0) {
  throw new Error('CORS_ORIGINS not set in .env file');
}

// Origins are matched exactly, so a trailing slash, path, or missing scheme would
// silently never match. Reject them (and "*") at startup instead.
for (const origin of allowedOrigins) {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new Error(`CORS_ORIGINS entry "${origin}" is not a valid origin (expected e.g. http://localhost:5173)`);
  }
  // Non-http(s) schemes (e.g. "localhost:5173" parses as scheme "localhost:") have an opaque "null" origin.
  if (parsed.origin === 'null') {
    throw new Error(`CORS_ORIGINS entry "${origin}" is not a valid origin (expected e.g. http://localhost:5173)`);
  }
  if (parsed.origin !== origin) {
    throw new Error(`CORS_ORIGINS entry "${origin}" must be a bare origin like "${parsed.origin}" (no path or trailing slash)`);
  }
}

export default allowedOrigins;
