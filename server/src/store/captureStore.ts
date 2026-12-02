import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { getBinById } from '../db/bins.ts';
import { CapturedRequestModel } from '../db/capturedRequests.ts';

// Storage seam for the capture endpoint: Bins live in Postgres, Captured
// Requests in MongoDB (see docs/adr/0001-mongodb-for-captured-requests.md).

export interface CapturedRequestInput {
  binId: string;
  method: string;
  headers: [name: string, value: string][];
  body: Buffer;
  bodySize: number;
  sourceIp: string | null;
  receivedAt: Date;
}

export interface CapturedRequest extends CapturedRequestInput {
  id: string;
}

// Postgres "invalid_text_representation": the Bin ID is not a valid UUID.
const INVALID_TEXT_REPRESENTATION = '22P02';

export const binExists = async (binId: string): Promise<boolean> => {
  try {
    return (await getBinById(binId)) !== null;
  } catch (error) {
    // A malformed Bin ID can't name a Bin; answer like any unknown Bin.
    if (error instanceof pg.DatabaseError && error.code === INVALID_TEXT_REPRESENTATION) {
      return false;
    }
    throw error;
  }
};

// Resolves only once MongoDB has acknowledged the write.
export const saveCapturedRequest = async (
  input: CapturedRequestInput,
): Promise<CapturedRequest> => {
  const id = randomUUID();

  await CapturedRequestModel.create({
    _id: id,
    binId: input.binId,
    method: input.method,
    headers: input.headers.map(([name, value]) => ({ name, value })),
    body: input.body,
    bodySize: input.bodySize,
    sourceIp: input.sourceIp,
    receivedAt: input.receivedAt,
  });

  return { id, ...input };
};
