import express from 'express';
import type { RequestHandler } from 'express';
import pg from 'pg';
import { createBin, getBins, getBinById } from '../db/bins.ts';
import { binExists, getCapturedRequest, listCapturedRequests } from '../store/captureStore.ts';
import { addConnection, removeConnection } from '../realtime/connectionRegistry.ts';
import { toBinResponse } from '../utils/binResponse.ts';

const binRouter = express.Router();
const HEARTBEAT_INTERVAL_MS = 15000;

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
    res.status(201).json(toBinResponse(bin));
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

const getBinsHandler: RequestHandler<Record<string, never>, unknown> = async (_req, res) => {
  try {
    const bins = await getBins();
    const binResponses = bins.map(toBinResponse);
    res.status(200).json({ data: binResponses });
  } catch(error) {
    console.error('Failed to get all bins', error);
    res.status(500).json({ message: 'Failed to get all bins' });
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

    res.status(200).json(toBinResponse(bin));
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

const getBinEventsHandler: RequestHandler<{ id: string }, unknown> = async (req, res) => {
  const id = req.params.id;

  try {
    // if bin doesn't exist, return a 404
    if (!(await binExists(id))) {
      res.status(404).json(binNotFound);
      return;
    }
  } catch (error) {
    console.error('Failed to get bin events', error);
    res.status(500).json({ message: 'Failed to get bin events' });
    return;
  }

  // configure response headers
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  // send headers immediately
  res.flushHeaders();

  // send first event
  const payload = JSON.stringify({ binId: id });
  res.write(`event: connected\ndata: ${payload}\n\n`);

  // register response object
  addConnection(id, res);

  // start heartbeat (message the server sends, on a timer, to show the connection is still alive)
  const heartbeat = setInterval(() => {
    res.write(':heartbeat\n');
  }, HEARTBEAT_INTERVAL_MS);

  // on connection close, clear heartbeat and unregister response object
  res.on('close', () => {
    clearInterval(heartbeat);
    removeConnection(id, res);
  });
};

const binNotFound = { error: { code: 'BIN_NOT_FOUND' }, message: 'Bin not found' };

const listCapturedRequestsHandler: RequestHandler<{ id: string }, unknown> = async (req, res) => {
  const binId = req.params.id;

  try {
    // Unknown and malformed Bin IDs alike are 404; an empty Bin is 200 [].
    if (!(await binExists(binId))) {
      res.status(404).json(binNotFound);
      return;
    }

    const data = await listCapturedRequests(binId);
    res.status(200).json({ data });
  } catch (error) {
    console.error('Failed to list captured requests', error);
    res.status(500).json({ message: 'Failed to list captured requests' });
  }
};

type CapturedRequestParams = { binId: string; requestId: string };

const getCapturedRequestHandler: RequestHandler<CapturedRequestParams, unknown> = async (req, res) => {
  const { binId, requestId } = req.params;

  try {
    if (!(await binExists(binId))) {
      res.status(404).json(binNotFound);
      return;
    }

    const request = await getCapturedRequest(binId, requestId);

    if (!request) {
      res.status(404).json({ error: { code: 'REQUEST_NOT_FOUND' }, message: 'Request not found' });
      return;
    }

    res.status(200).json(request);
  } catch (error) {
    console.error('Failed to get captured request', error);
    res.status(500).json({ message: 'Failed to get captured request' });
  }
};

binRouter.get('/bins', getBinsHandler);
binRouter.post('/bins', createBinHandler);
binRouter.get('/bins/:id', getBinDetailsHandler);
binRouter.get('/bins/:id/events', getBinEventsHandler);
binRouter.get('/bins/:id/requests', listCapturedRequestsHandler);
binRouter.get('/bins/:binId/requests/:requestId', getCapturedRequestHandler);

export default binRouter;
