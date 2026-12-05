import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { getBinById } from '../db/bins.ts';
import { CapturedRequestModel } from '../db/capturedRequests.ts';
import type { CapturedRequestDocument } from '../db/capturedRequests.ts';
import { buildBinUrl } from '../utils/binUrl.ts';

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

// Dashboard list item; field names follow the client's existing contract.
export interface CapturedRequestSummary {
  id: string;
  method: string;
  path: string;
  contentType: string | null;
  size: number;
  timestamp: string;
}

type StoredHeader = { name: string; value: string };

type SummarySource = Pick<
  CapturedRequestDocument,
  '_id' | 'binId' | 'method' | 'headers' | 'bodySize' | 'receivedAt'
>;

// First Content-Type header, matched case-insensitively.
const findContentType = (headers: StoredHeader[]): string | null =>
  headers.find(({ name }) => name.toLowerCase() === 'content-type')?.value ?? null;

const toSummary = (doc: SummarySource): CapturedRequestSummary => ({
  id: doc._id,
  method: doc.method,
  // Every Captured Request arrives at exactly this path.
  path: `/capture/${doc.binId}`,
  contentType: findContentType(doc.headers),
  size: doc.bodySize,
  timestamp: doc.receivedAt.toISOString(),
});

// Same shape as a list item, built from a just-saved Captured Request so the
// live stream and the list endpoint can't drift apart.
export const summarizeCapturedRequest = (
  captured: CapturedRequest,
): CapturedRequestSummary =>
  toSummary({
    _id: captured.id,
    binId: captured.binId,
    method: captured.method,
    headers: captured.headers.map(([name, value]) => ({ name, value })),
    bodySize: captured.bodySize,
    receivedAt: captured.receivedAt,
  });

// Newest first, ID as tiebreak. Bodies are not loaded for the list.
export const listCapturedRequests = async (
  binId: string,
): Promise<CapturedRequestSummary[]> => {
  const docs = await CapturedRequestModel.find({ binId })
    .select({ body: 0, sourceIp: 0 })
    .sort({ receivedAt: -1, _id: 1 })
    .lean<SummarySource[]>();

  return docs.map(toSummary);
};

// Dashboard detail view; extends the summary with headers and body.
export interface CapturedRequestDetail extends CapturedRequestSummary {
  url: string;
  ip: string | null;
  headers: Record<string, string | string[]>;
  queryParameters: Record<string, string | string[]>;
  body: string | null;
  bodyEncoding: 'utf8' | 'base64' | null;
}

// Groups headers case-insensitively under the first casing seen. A header
// sent once maps to a string, a repeated one to its values in arrival order.
const groupHeaders = (headers: StoredHeader[]): Record<string, string | string[]> => {
  const groups = new Map<string, { name: string; values: string[] }>();
  for (const { name, value } of headers) {
    const key = name.toLowerCase();
    const group = groups.get(key);
    if (group) group.values.push(value);
    else groups.set(key, { name, values: [value] });
  }

  return Object.fromEntries(
    [...groups.values()].map(({ name, values }) => [
      name,
      values.length === 1 ? (values[0] as string) : values,
    ]),
  );
};

// Fatal: any invalid byte sequence throws instead of becoming U+FFFD.
const strictUtf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

const encodeBody = (
  body: Buffer,
): Pick<CapturedRequestDetail, 'body' | 'bodyEncoding'> => {
  if (body.length === 0) return { body: null, bodyEncoding: null };
  try {
    return { body: strictUtf8.decode(body), bodyEncoding: 'utf8' };
  } catch {
    return { body: body.toString('base64'), bodyEncoding: 'base64' };
  }
};

// Matches on both IDs so a request is never found under another Bin.
export const getCapturedRequest = async (
  binId: string,
  requestId: string,
): Promise<CapturedRequestDetail | null> => {
  // Hydrated (not lean) so `body` is cast back to a Buffer.
  const doc = await CapturedRequestModel.findOne({ _id: requestId, binId });
  if (!doc) return null;

  return {
    ...toSummary(doc),
    url: buildBinUrl(binId),
    ip: doc.sourceIp,
    headers: groupHeaders(doc.headers),
    // The capture URL rejects query strings, so there are never any.
    queryParameters: {},
    ...encodeBody(doc.body),
  };
};
