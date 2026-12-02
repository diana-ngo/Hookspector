import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import allowedOrigins from './config/cors.ts';
import pool from './db/postgres.ts';
import { connectMongo } from './db/mongo.ts';
import binRouter from './routes/bins.ts';
import captureRouter from './routes/capture.ts';
import apiRouter from './routes/api.ts';

const app = express();
const PORT = process.env.PORT || 3000; // reads port form .env

// Before express.json() so captured bodies stay raw.
app.use(captureRouter);
// CORS covers every dashboard API router under /api; the capture URL never sends CORS headers.
// Disallowed origins get no CORS headers (the browser blocks them), not a 403.
// Before express.json() so JSON parse errors still carry CORS headers.
app.use('/api', cors({ origin: allowedOrigins }));
app.use(express.json());
app.use('/api', apiRouter);

app.get('/', (_req, res) => {
  res.send('Hookspector server is running');
});

app.use('/api', binRouter);

const result = await pool.query<{ now: Date }>('SELECT NOW()');
console.log('Connected to Postgres at', result.rows[0]?.now);

await connectMongo();

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
