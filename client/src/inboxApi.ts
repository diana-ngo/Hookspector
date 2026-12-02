export type Inbox = {
  id: string;
  name: string | null;
  url: string;
  createdAt: string;
};

export type RequestSummary = {
  id: string;
  method: string;
  path: string;
  contentType: string | null;
  size: number;
  timestamp: string;
};

export interface InboxApi {
  listInboxes(): Promise<{ data: Inbox[] }>;
  getInbox(id: string): Promise<Inbox | null>;
  listRequests(inboxId: string): Promise<{ data: RequestSummary[] } | null>;
  createInbox(name: string): Promise<{ id: string }>;
}
