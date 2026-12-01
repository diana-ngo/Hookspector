import type { LoaderFunctionArgs } from 'react-router';
import { mockInboxApi } from './mockInboxApi';

export async function loadInbox({ params }: LoaderFunctionArgs) {
  const inboxId = params.inboxId;
  if (!inboxId) return { inbox: null };

  try {
    const inbox = await mockInboxApi.getInbox(inboxId);
    if (!inbox) return { inbox: null };

    try {
      const requests = await mockInboxApi.listRequests(inboxId);
      if (!requests) return { inbox: null };

      return { inbox, history: { data: requests.data, loadedAt: Date.now() } };
    } catch {
      return { inbox, historyError: 'Could not load request history.' };
    }
  } catch {
    return { error: 'Could not load this inbox.' };
  }
}
