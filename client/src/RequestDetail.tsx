import { useEffect } from 'react';
import { Link, useLoaderData, useOutletContext, useParams } from 'react-router';
import type { InboxListContext } from './App';
import type { RequestDetail as CapturedRequest } from './inboxApi';
import type { loadRequestDetail } from './inboxRoutes';
import { formatRelativeTime, formatRequestBody, formatSize } from './requestFormatting';

const exactTime = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  timeZoneName: 'short',
});
const byteCount = new Intl.NumberFormat(undefined, {
  style: 'unit',
  unit: 'byte',
  unitDisplay: 'long',
});

function RequestMetadata({ request, loadedAt }: { request: CapturedRequest; loadedAt: number }) {
  return (
    <section className="request-detail-panel">
      <h2>Summary</h2>
      <dl className="request-metadata">
        <div>
          <dt>Method</dt>
          <dd>
            <code>{request.method}</code>
          </dd>
        </div>
        <div>
          <dt>URL</dt>
          <dd>
            <code>{request.url}</code>
          </dd>
        </div>
        {request.ip !== null && (
          <div>
            <dt>Source IP</dt>
            <dd>
              <code>{request.ip}</code>
            </dd>
          </div>
        )}
        {request.contentType !== null && (
          <div>
            <dt>Content type</dt>
            <dd>
              <code>{request.contentType}</code>
            </dd>
          </div>
        )}
        <div>
          <dt>Size</dt>
          <dd>
            {formatSize(request.size)} ({byteCount.format(request.size)})
          </dd>
        </div>
        <div>
          <dt>Received</dt>
          <dd>
            {formatRelativeTime(request.timestamp, loadedAt)}
            <br />
            <time dateTime={request.timestamp}>
              {exactTime.format(new Date(request.timestamp))}
            </time>
          </dd>
        </div>
      </dl>
    </section>
  );
}

function RequestFields({
  heading,
  headingId,
  fields,
}: {
  heading: string;
  headingId: string;
  fields: Record<string, string | string[]>;
}) {
  const rows = Object.entries(fields).flatMap(([name, value]) => {
    const values = Array.isArray(value) ? value : [value];
    return values.map((entry, index) => ({ name, entry, index }));
  });

  return (
    <section className="request-detail-panel">
      <h2 id={headingId}>{heading}</h2>
      {rows.length === 0 ? (
        <p className="request-fields-empty">None</p>
      ) : (
        <table className="request-fields-table" aria-labelledby={headingId}>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, entry, index }) => (
              <tr key={`${name}:${index}`}>
                <th scope="row">
                  <code>{name}</code>
                </th>
                <td>
                  <code>{entry}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function RequestBody({ body, bodyEncoding }: Pick<CapturedRequest, 'body' | 'bodyEncoding'>) {
  const text = formatRequestBody(body, bodyEncoding);

  return (
    <section className="request-detail-panel">
      <h2>Body</h2>
      {text === null ? (
        <p className="request-body-note">No body</p>
      ) : (
        <>
          {bodyEncoding === 'base64' && <p className="request-body-note">Encoding: base64</p>}
          <pre className="request-body-text" tabIndex={0} aria-label="Captured request body">
            {text}
          </pre>
        </>
      )}
    </section>
  );
}

export default function RequestDetail() {
  const { request, error, loadedAt, notFound } = useLoaderData<typeof loadRequestDetail>();
  const { refreshInboxList } = useOutletContext<InboxListContext>();
  const { inboxId } = useParams();
  const inboxMissing = notFound === 'BIN_NOT_FOUND';

  useEffect(() => {
    if (inboxMissing) refreshInboxList();
  }, [inboxMissing, inboxId, refreshInboxList]);

  return (
    <>
      <Link className="inbox-back-link" to={inboxMissing ? '/' : '..'}>
        <span className="inbox-back-arrow" aria-hidden="true">
          ←
        </span>
        {inboxMissing ? 'All inboxes' : 'Back to requests'}
      </Link>
      <h1>Request details</h1>
      {request ? (
        <div className="request-detail-grid">
          <div className="request-detail-column">
            <RequestMetadata request={request} loadedAt={loadedAt} />
            <RequestFields
              heading="Query parameters"
              headingId="request-query-title"
              fields={request.queryParameters}
            />
          </div>
          <div className="request-detail-column">
            <RequestFields
              heading="Headers"
              headingId="request-headers-title"
              fields={request.headers}
            />
            <RequestBody body={request.body} bodyEncoding={request.bodyEncoding} />
          </div>
        </div>
      ) : (
        <p role="status">{error ?? (inboxMissing ? 'Inbox not found' : 'Request not found')}</p>
      )}
    </>
  );
}
