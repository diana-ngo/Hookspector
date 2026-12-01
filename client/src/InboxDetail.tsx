import { useEffect, useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import type { RequestSummary } from './inboxApi';
import { inboxLabel } from './inboxLabel';
import type { loadInbox } from './inboxRoutes';
import { formatRelativeTime, formatSize } from './requestFormatting';

const sampleRequests: RequestSummary[] = [
  {
    id: 'req_456',
    method: 'POST',
    path: '/capture/a3f927',
    contentType: 'application/json',
    size: 29,
    timestamp: '2026-11-23T22:02:00Z',
  },
  {
    id: 'req_789',
    method: 'GET',
    path: '/capture/a3f927',
    contentType: null,
    size: 0,
    timestamp: '2026-11-23T22:01:00Z',
  },
];

function InboxEndpoint({ url }: { url: string }) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');

  useEffect(() => {
    if (copyStatus !== 'copied') return;

    const timeout = window.setTimeout(() => setCopyStatus('idle'), 2000);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  async function copyUrl() {
    setCopyStatus('copying');

    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  }

  return (
    <section className="inbox-endpoint" aria-labelledby="inbox-endpoint-title">
      <h2 id="inbox-endpoint-title">Endpoint URL</h2>
      <div className="inbox-endpoint-row">
        <code>{url}</code>
        <button
          className="secondary-button"
          type="button"
          aria-live="polite"
          aria-disabled={copyStatus === 'copying'}
          onClick={() => {
            if (copyStatus !== 'copying') void copyUrl();
          }}
        >
          {copyStatus === 'copied' ? 'Copied' : 'Copy URL'}
        </button>
      </div>
      {copyStatus === 'error' && (
        <p className="inbox-endpoint-error" role="alert">
          Could not copy the URL. Select the URL to copy it manually.
        </p>
      )}
    </section>
  );
}

export default function InboxDetail() {
  const { inbox, error } = useLoaderData<typeof loadInbox>();
  const [now] = useState(Date.now);
  const requestCount = sampleRequests.length;

  return (
    <>
      <Link className="inbox-back-link" to="/">
        <span className="inbox-back-arrow" aria-hidden="true">
          ←
        </span>
        All inboxes
      </Link>
      <h1>{inbox ? inboxLabel(inbox) : (error ?? 'Inbox not found')}</h1>
      {inbox && (
        <>
          <InboxEndpoint key={inbox.url} url={inbox.url} />
          <section className="inbox-requests" aria-labelledby="inbox-requests-title">
            <header className="inbox-requests-header">
              <div className="inbox-requests-summary">
                <h2 id="inbox-requests-title">Requests</h2>
                <p>
                  {requestCount} {requestCount === 1 ? 'request' : 'requests'}
                </p>
              </div>
              <button className="secondary-button" type="button" disabled>
                Refresh
              </button>
            </header>
            {requestCount > 0 ? (
              <div
                className="inbox-requests-scroll"
                role="region"
                aria-label="Request history"
                tabIndex={0}
              >
                <table className="inbox-requests-table" aria-labelledby="inbox-requests-title">
                  <thead>
                    <tr>
                      <th scope="col">Method</th>
                      <th scope="col">Content type</th>
                      <th scope="col">Size</th>
                      <th scope="col">Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sampleRequests.map((request) => (
                      <tr key={request.id} title={request.timestamp}>
                        <td>{request.method}</td>
                        <td>{request.contentType ?? '—'}</td>
                        <td>{formatSize(request.size)}</td>
                        <td>
                          <time dateTime={request.timestamp}>
                            {formatRelativeTime(request.timestamp, now)}
                          </time>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="inbox-requests-empty">
                <p>
                  <strong>No requests yet</strong>
                </p>
                <p>Send a request to the capture URL, then click Refresh.</p>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
