import type { Inbox, InboxApi, RequestSummary } from './inboxApi';
import mockData from './mock-data.json';

const inboxes: Inbox[] = [...mockData.bins];
const requestsByInboxId = new Map<string, RequestSummary[]>(
  Object.entries(mockData.requestsByInboxId),
);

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
    const data = requests.toSorted(
      (first, second) =>
        Date.parse(second.timestamp) - Date.parse(first.timestamp) ||
        first.id.localeCompare(second.id),
    );
    return Promise.resolve({ data });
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
