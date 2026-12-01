const raw = process.env.CORS_ORIGINS;

// Exact-match allowlist of dashboard origins, e.g. "http://localhost:5173,https://app.example.com".
const allowedOrigins = (raw ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

if (allowedOrigins.length === 0) {
  throw new Error('CORS_ORIGINS not set in .env file');
}

export default allowedOrigins;
