import type { Response } from 'express';

const connectionsByBinId = new Map<string, Set<Response>>();

export const addConnection = (binId: string, res: Response) => {
  let binConnections = connectionsByBinId.get(binId);

  if (!binConnections) {
    binConnections = new Set<Response>();
    connectionsByBinId.set(binId, binConnections);
  }

  binConnections.add(res);
};

export const removeConnection = (binId: string, res: Response) => {
  const binConnections = connectionsByBinId.get(binId);

  if (!binConnections) {
    return;
  }

  binConnections.delete(res);

  if (binConnections.size === 0) {
    connectionsByBinId.delete(binId);
  }
};

export const findConnections = (binId: string): Set<Response> => {
  return connectionsByBinId.get(binId) ?? new Set();
};