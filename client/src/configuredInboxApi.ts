import type { InboxApi } from './inboxApi';
import { liveInboxApi, openLiveInboxEventStream } from './liveInboxApi';
import { mockInboxApi } from './mockInboxApi';

const isMockMode = import.meta.env.VITE_USE_MOCK === 'true';

export const inboxApi: InboxApi = isMockMode ? mockInboxApi : liveInboxApi;

export function openInboxEventStream(inboxId: string): EventSource | null {
  return isMockMode ? null : openLiveInboxEventStream(inboxId);
}
