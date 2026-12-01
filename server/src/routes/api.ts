import express from 'express';

const apiRouter = express.Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

export default apiRouter;
