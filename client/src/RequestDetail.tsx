import { Link } from 'react-router';

export default function RequestDetail() {
  return (
    <>
      <Link className="inbox-back-link" to="..">
        <span className="inbox-back-arrow" aria-hidden="true">
          ←
        </span>
        Back to requests
      </Link>
      <h1>Request details</h1>
      <div className="request-detail-grid">
        <div className="request-detail-column">
          <section className="request-detail-panel">
            <h2>Summary</h2>
          </section>
          <section className="request-detail-panel">
            <h2>Query parameters</h2>
          </section>
        </div>
        <div className="request-detail-column">
          <section className="request-detail-panel">
            <h2>Headers</h2>
          </section>
          <section className="request-detail-panel">
            <h2>Body</h2>
          </section>
        </div>
      </div>
    </>
  );
}
