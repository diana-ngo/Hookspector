import { Schema, model } from 'mongoose';

// One document per Captured Request (see docs/adr/0001-mongodb-for-captured-requests.md).
// Linked to its Bin (Postgres) by ID only; no cross-database integrity.
export interface CapturedRequestDocument {
  _id: string;
  binId: string;
  method: string;
  // Ordered pairs keep original casing, order and repeated headers.
  headers: { name: string; value: string }[];
  // Raw bytes as received (BSON BinData), never decoded.
  body: Buffer;
  bodySize: number;
  sourceIp: string | null;
  receivedAt: Date;
}

const headerSchema = new Schema<{ name: string; value: string }>(
  {
    name: { type: String, required: true },
    // Header values may legitimately be empty strings.
    value: { type: String, default: '' },
  },
  { _id: false },
);

const capturedRequestSchema = new Schema<CapturedRequestDocument>(
  {
    // App-generated, non-sequential request ID returned to the sender.
    _id: { type: String, required: true },
    binId: { type: String, required: true },
    method: { type: String, required: true },
    headers: { type: [headerSchema], default: [] },
    // Not `required`: Mongoose rejects empty Buffers as missing, but an
    // empty body is valid. Default keeps it a Buffer, never null.
    body: { type: Buffer, default: () => Buffer.alloc(0) },
    bodySize: { type: Number, required: true },
    sourceIp: { type: String, default: null },
    receivedAt: { type: Date, required: true },
  },
  { strict: true, versionKey: false },
);

// Dashboard lists a Bin's Captured Requests newest first.
capturedRequestSchema.index({ binId: 1, receivedAt: -1 });

export const CapturedRequestModel = model<CapturedRequestDocument>(
  'CapturedRequest',
  capturedRequestSchema,
);
