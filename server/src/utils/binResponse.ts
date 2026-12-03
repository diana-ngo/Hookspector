import type { Bin } from '../db/bins.ts';
import { buildBinUrl } from './binUrl.ts';

export type BinResponse = {
  id: string;
  name: string;
  url: string;
  createdAt: Date;
};

export function toBinResponse(dbRow: Bin): BinResponse {
  return { 
    id: dbRow.id, 
    name: dbRow.name, 
    url: buildBinUrl(dbRow.id), 
    createdAt: dbRow.created_at 
  };
}
