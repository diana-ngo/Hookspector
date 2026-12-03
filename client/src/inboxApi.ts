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

export type RequestDetail = RequestSummary & {
  url: string;
  ip: string | null;
  headers: Record<string, string | string[]>;
  queryParameters: Record<string, string | string[]>;
  body: string | null;
  bodyEncoding: 'utf8' | 'base64' | null;
};

export interface InboxApi {
  listInboxes(): Promise<{ data: Inbox[] }>;
  getInbox(id: string): Promise<Inbox | null>;
  listRequests(inboxId: string): Promise<{ data: RequestSummary[] } | null>;
  getRequest(inboxId: string, requestId: string): Promise<RequestDetail | null>;
  createInbox(name: string): Promise<{ id: string }>;
}
