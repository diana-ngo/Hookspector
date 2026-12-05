import type { CapturedRequestSummary } from '../store/captureStore.ts';
import { findConnections } from './connectionRegistry.ts';

// Pushes a new Captured Request to every live stream open for its Bin
// (see docs/adr/0002-in-process-fan-out-for-live-captured-requests.md).
// No `id:` line: the stream never replays, so Last-Event-ID has no meaning.
export const broadcastCapturedRequest = (
  binId: string,
  summary: CapturedRequestSummary,
): void => {
  const frame = `event: captured-request\ndata: ${JSON.stringify(summary)}\n\n`;

  for (const res of findConnections(binId)) {
    // One broken stream must not stop the push to the others.
    if (res.writableEnded || res.destroyed) continue;
    try {
      res.write(frame);
    } catch (error) {
      console.error(`Failed to push Captured Request to a stream for Bin ${binId}`, error);
    }
  }
};
