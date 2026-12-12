import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import { openInboxEventStream } from './configuredInboxApi';
import { inboxLabel } from './inboxLabel';
import { loadRequestHistory, type loadInbox } from './inboxRoutes';
import Logo from './Logo';
import { formatRelativeTime, formatSize } from './requestFormatting';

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

const historyTime = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

type RequestHistory = NonNullable<Awaited<ReturnType<typeof loadRequestHistory>>>;

function InboxRequests({
  inboxId,
  initialHistory,
  historyError,
}: {
  inboxId: string;
  initialHistory: RequestHistory | undefined;
  historyError: string | undefined;
}) {
  const reloadInFlight = useRef(false);
  const reloadPending = useRef(false);
  const [refreshedHistory, setRefreshedHistory] = useState<RequestHistory>();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const history = refreshedHistory ?? initialHistory;
  const requestCount = history?.data.length;

  const reloadHistory = useCallback(async () => {
    if (reloadInFlight.current) {
      reloadPending.current = true;
      return;
    }

    reloadInFlight.current = true;
    setIsRefreshing(true);
    try {
      do {
        reloadPending.current = false;
        try {
          const updated = await loadRequestHistory(inboxId);
          if (updated) setRefreshedHistory(updated);
          setRefreshFailed(updated === null);
        } catch {
          setRefreshFailed(true);
        }
      } while (reloadPending.current);
    } finally {
      reloadInFlight.current = false;
      setIsRefreshing(false);
    }
  }, [inboxId]);

  useEffect(() => {
    const stream = openInboxEventStream(inboxId);
    if (!stream) return;

    function handleHistoryUpdate() {
      void reloadHistory();
    }

    stream.addEventListener('connected', handleHistoryUpdate);
    stream.addEventListener('captured-request', handleHistoryUpdate);
    return () => {
      stream.removeEventListener('connected', handleHistoryUpdate);
      stream.removeEventListener('captured-request', handleHistoryUpdate);
      stream.close();
    };
  }, [inboxId, reloadHistory]);

  return (
    <section className="inbox-requests" aria-labelledby="inbox-requests-title">
      <header className="inbox-requests-header">
        <div className="inbox-requests-summary">
          <h2 id="inbox-requests-title">Requests</h2>
          {requestCount !== undefined && (
            <p>
              {requestCount} {requestCount === 1 ? 'request' : 'requests'}
            </p>
          )}
        </div>
        {history && (
          <div className="inbox-requests-actions">
            <p aria-live="polite">
              Last updated{' '}
              <time dateTime={new Date(history.loadedAt).toISOString()}>
                {historyTime.format(history.loadedAt)}
              </time>
            </p>
            <button
              className="secondary-button"
              type="button"
              disabled={isRefreshing}
              onClick={() => void reloadHistory()}
            >
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        )}
      </header>
      {history && refreshFailed && (
        <p className="inbox-requests-error" role="alert">
          Could not refresh request history. Click Refresh to try again.
        </p>
      )}
      {!history && historyError ? (
        <div className="inbox-requests-retry">
          <p className="inbox-requests-error" role="alert">
            {historyError}
          </p>
          <button
            className="secondary-button"
            type="button"
            disabled={isRefreshing}
            onClick={() => void reloadHistory()}
          >
            {isRefreshing ? 'Retrying…' : 'Retry'}
          </button>
        </div>
      ) : history && history.data.length > 0 ? (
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
              {history.data.map((request) => (
                <tr key={request.id} title={request.timestamp}>
                  <td>
                    <Link
                      className="request-row-link"
                      to={`requests/${encodeURIComponent(request.id)}`}
                      aria-label={`View ${request.method} request ${request.id}`}
                    >
                      {request.method}
                    </Link>
                  </td>
                  <td>{request.contentType ?? '—'}</td>
                  <td>{formatSize(request.size)}</td>
                  <td>
                    <time dateTime={request.timestamp}>
                      {formatRelativeTime(request.timestamp, history.loadedAt)}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="inbox-requests-empty">
          <Logo variant="tile" size={44} />
          <p>
            <strong>No requests yet</strong>
          </p>
          <p>Send a request to the capture URL, then click Refresh.</p>
        </div>
      )}
    </section>
  );
}

export default function InboxDetail() {
  const { inbox, error, history, historyError } = useLoaderData<typeof loadInbox>();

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
          <InboxRequests
            key={inbox.id}
            inboxId={inbox.id}
            initialHistory={history}
            historyError={historyError}
          />
        </>
      )}
    </>
  );
}
