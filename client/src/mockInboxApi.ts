import type { Inbox, InboxApi } from './inboxApi';
import mockData from './mock-data.json';

const inboxes: Inbox[] = [...mockData.bins];
const requestsByInboxId = new Map(Object.entries(mockData.requestsByInboxId));

function mockFields(fields: Record<string, string | string[] | undefined>) {
  return Object.fromEntries(
    Object.entries(fields).filter(
      (entry): entry is [string, string | string[]] => entry[1] !== undefined,
    ),
  );
}

export const mockInboxApi: InboxApi = {
  listInboxes() {
    return Promise.resolve({ data: [...inboxes] });
  },

  getInbox(id) {
    return Promise.resolve(inboxes.find((inbox) => inbox.id === id) ?? null);
  },

  listRequests(inboxId) {
    if (!inboxes.some((inbox) => inbox.id === inboxId)) return Promise.resolve(null);

    const requests = requestsByInboxId.get(inboxId) ?? [];
    const sorted = requests.toSorted(
      (first, second) =>
        Date.parse(second.timestamp) - Date.parse(first.timestamp) ||
        first.id.localeCompare(second.id),
    );
    const data = sorted.map(({ id, method, path, contentType, size, timestamp }) => ({
      id,
      method,
      path,
      contentType,
      size,
      timestamp,
    }));
    return Promise.resolve({ data });
  },

  getRequest(inboxId, requestId) {
    if (!inboxes.some((inbox) => inbox.id === inboxId)) {
      return Promise.resolve({ error: { code: 'BIN_NOT_FOUND' } });
    }

    const request = requestsByInboxId.get(inboxId)?.find(({ id }) => id === requestId);
    if (!request) return Promise.resolve({ error: { code: 'REQUEST_NOT_FOUND' } });

    const { bodyEncoding, headers, queryParameters } = request;
    if (bodyEncoding !== 'utf8' && bodyEncoding !== 'base64' && bodyEncoding !== null) {
      return Promise.reject(new Error(`Invalid body encoding for mock request ${requestId}`));
    }

    return Promise.resolve({
      ...request,
      bodyEncoding,
      headers: mockFields(headers),
      queryParameters: mockFields(queryParameters),
    });
  },

  createInbox(name) {
    const id = crypto.randomUUID();
    inboxes.push({
      id,
      name,
      url: `https://hookspector.example/capture/${id}`,
      createdAt: new Date().toISOString(),
    });
    return Promise.resolve({ id });
  },
};
