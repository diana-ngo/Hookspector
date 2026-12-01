import cors from 'cors';
import express from 'express';
import allowedOrigins from '../config/cors.ts';

const apiRouter = express.Router();

// CORS lives on the dashboard API only; the capture URL never sends CORS headers.
// Disallowed origins get no CORS headers (the browser blocks them), not a 403.
apiRouter.use(cors({ origin: allowedOrigins }));

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

export default apiRouter;
