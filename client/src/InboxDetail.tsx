import { useEffect, useState } from 'react';
import { Link, useLoaderData } from 'react-router';
import { inboxLabel } from './inboxLabel';
import type { loadInbox } from './inboxRoutes';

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
                <p>0 requests</p>
              </div>
              <button className="secondary-button" type="button" disabled>
                Refresh
              </button>
            </header>
            <div className="inbox-requests-empty">
              <p>
                <strong>No requests yet</strong>
              </p>
              <p>Send a request to the capture URL, then click Refresh.</p>
            </div>
          </section>
        </>
      )}
    </>
  );
}
