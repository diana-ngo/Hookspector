import type { InboxApi } from './inboxApi';
import { liveInboxApi } from './liveInboxApi';
import { mockInboxApi } from './mockInboxApi';

export const inboxApi: InboxApi =
  import.meta.env.VITE_USE_MOCK === 'true' ? mockInboxApi : liveInboxApi;
