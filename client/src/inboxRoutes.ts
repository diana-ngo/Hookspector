import type { LoaderFunctionArgs } from 'react-router';
import { inboxApi } from './configuredInboxApi';

export async function loadRequestHistory(inboxId: string) {
  const requests = await inboxApi.listRequests(inboxId);
  return requests && { data: requests.data, loadedAt: Date.now() };
}

export async function loadInbox({ params }: LoaderFunctionArgs) {
  console.log('hi');
  const inboxId = params.inboxId;
  if (!inboxId) return { inbox: null };

  try {
    const inbox = await inboxApi.getInbox(inboxId);
    if (!inbox) return { inbox: null };

    try {
      const history = await loadRequestHistory(inboxId);
      if (!history) return { inbox: null };

      return { inbox, history };
    } catch {
      return { inbox, historyError: 'Could not load request history.' };
    }
  } catch {
    return { error: 'Could not load this inbox.' };
  }
}

export async function loadRequestDetail({ params }: LoaderFunctionArgs) {
  const { inboxId, requestId } = params;
  if (!inboxId) return { request: null, notFound: 'BIN_NOT_FOUND' as const };
  if (!requestId) return { request: null, notFound: 'REQUEST_NOT_FOUND' as const };

  try {
    const request = await inboxApi.getRequest(inboxId, requestId);
    if ('error' in request) return { request: null, notFound: request.error.code };

    return { request, loadedAt: Date.now() };
  } catch {
    return { request: null, error: 'Could not load this request.' };
  }
}
