import express from 'express';
import type { RequestHandler } from 'express';
import pg from 'pg';
import { createBin } from '../db/bins.ts';
import { buildBinUrl } from '../utils/binUrl.ts';

const binRouter = express.Router();

// What the client *might* send. `unknown` because nothing is validated yet;
// `| undefined` because there's no body at all without a JSON Content-Type.
type CreateBinBody = { binName?: unknown } | undefined;

const createBinHandler: RequestHandler<Record<string, never>, unknown, CreateBinBody> = async (req, res) => {
  const binName = req.body?.binName;

  if (typeof binName !== 'string' || binName.trim().length < 1) {
    res.status(400).json({ message: 'Bin name should be a string of length at least 1' });
    return;
  }

  try {
    const bin = await createBin(binName);

    res.status(201).json({ 
      id: bin.id, 
      name: bin.name, 
      url: buildBinUrl(bin.id), 
      createdAt: bin.created_at });
  } catch(error) {
    // Bin creation fails due to violation of unique bin name constraint
    if (error instanceof pg.DatabaseError && error.code === '23505') {
      res.status(409).json({ message: 'A bin with that name already exists' });
      return;
    }

    console.error('Failed to create bin', error);
    res.status(500).json({ message: 'Failed to create bin' });
  }
};

binRouter.post('/bins', createBinHandler);

export default binRouter;
