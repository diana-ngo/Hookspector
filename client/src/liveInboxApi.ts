import {
  InboxNameConflictError,
  type Inbox,
  type InboxApi,
  type RequestDetail,
  type RequestSummary,
} from './inboxApi';

const apiBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || 'http://localhost:3000';

function binPath(id: string) {
  return `/api/bins/${encodeURIComponent(id)}`;
}

export function openLiveInboxEventStream(inboxId: string) {
  return new EventSource(new URL(`${binPath(inboxId)}/events`, apiBaseUrl));
}

function fetchApi(path: string, init?: RequestInit) {
  return fetch(new URL(path, apiBaseUrl), init);
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`Inbox API request failed (HTTP ${response.status}).`);
  }

  return (await response.json()) as T;
}

async function readError(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export const liveInboxApi: InboxApi = {
  async listInboxes() {
    return readJson<{ data: Inbox[] }>(await fetchApi('/api/bins'));
  },

  async createInbox(name) {
    const response = await fetchApi('/api/bins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ binName: name }),
    });

    if (response.status === 409) {
      const body = await readError(response);
      const message = isRecord(body) && typeof body.message === 'string' ? body.message : undefined;
      throw new InboxNameConflictError(message);
    }

    const body = await readJson<unknown>(response);
    if (!isRecord(body) || typeof body.id !== 'string' || body.id.length === 0) {
      throw new Error('Inbox API create response is missing an inbox ID.');
    }
    return { id: body.id };
  },

  async getInbox(id) {
    const response = await fetchApi(binPath(id));
    return response.status === 404 ? null : readJson<Inbox>(response);
  },

  async listRequests(inboxId) {
    const response = await fetchApi(`${binPath(inboxId)}/requests`);
    return response.status === 404 ? null : readJson<{ data: RequestSummary[] }>(response);
  },

  async getRequest(inboxId, requestId) {
    const response = await fetchApi(
      `${binPath(inboxId)}/requests/${encodeURIComponent(requestId)}`,
    );

    if (response.status === 404) {
      const body = await readError(response);
      const code = isRecord(body) && isRecord(body.error) ? body.error.code : undefined;
      if (code === 'BIN_NOT_FOUND' || code === 'REQUEST_NOT_FOUND') {
        return { error: { code } };
      }
    }

    return readJson<RequestDetail>(response);
  },
};
