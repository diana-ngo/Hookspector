import express from 'express';
import type { RequestHandler } from 'express';
import pg from 'pg';
import { createBin, getBinById } from '../db/bins.ts';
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

const getBinDetailsHandler: RequestHandler<{ id: string }, unknown> = async (req, res) => {
  const binId = req.params.id;

  try {
    const bin = await getBinById(binId);

    if (!bin) {
      res.status(404).json({ message: 'Bin not found' });
      return;
    }

    res.status(200).json({ 
      id: bin.id, 
      name: bin.name, 
      url: buildBinUrl(bin.id), 
      createdAt: bin.created_at 
    });
  } catch(error) {
    // Malformed bin id was sent
    if (error instanceof pg.DatabaseError && error.code === '22P02') {
      res.status(404).json({ message: 'Bin not found' });
      return;
    }

    console.error('Failed to get bin details', error);
    res.status(500).json({ message: 'Failed to get bin details' });
  }
};

binRouter.post('/bins', createBinHandler);
binRouter.get('/bins/:id', getBinDetailsHandler);

export default binRouter;
