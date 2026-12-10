import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate, useOutletContext } from 'react-router';
import { inboxApi } from './configuredInboxApi';
import { InboxNameConflictError, type Inbox } from './inboxApi';
import { inboxLabel } from './inboxLabel';
import Logo from './Logo';
import './App.css';

type InboxList =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; inboxes: Inbox[] };

export type InboxListContext = {
  inboxList: InboxList;
  refreshInboxList: () => void;
};

function inboxPath(id: string) {
  return `/inboxes/${encodeURIComponent(id)}`;
}

function SidebarInboxList({ inboxList }: { inboxList: InboxList }) {
  if (inboxList.status !== 'ready') return null;
  if (inboxList.inboxes.length === 0) return <p>No inboxes yet</p>;

  return (
    <ul className="inbox-list" role="list">
      {inboxList.inboxes.map((inbox) => (
        <li key={inbox.id}>
          <NavLink to={inboxPath(inbox.id)}>
            <Logo variant="mark" />
            <span>{inboxLabel(inbox)}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function DashboardInboxList({ inboxList, refreshInboxList }: InboxListContext) {
  if (inboxList.status === 'loading') {
    return <p role="status">Loading inboxes…</p>;
  }

  if (inboxList.status === 'error') {
    return (
      <div>
        <p role="alert">Could not load inboxes.</p>
        <button className="secondary-button" type="button" onClick={refreshInboxList}>
          Retry
        </button>
      </div>
    );
  }

  if (inboxList.inboxes.length === 0) {
    return (
      <div className="dashboard-empty">
        <Logo variant="tile" size={44} />
        <p>No inboxes yet</p>
      </div>
    );
  }

  return (
    <table className="inbox-table">
      <thead>
        <tr>
          <th scope="col">Inbox</th>
          <th scope="col">Endpoint URL</th>
        </tr>
      </thead>
      <tbody>
        {inboxList.inboxes.map((inbox) => (
          <tr key={inbox.id}>
            <th scope="row">
              <Link to={inboxPath(inbox.id)}>{inboxLabel(inbox)}</Link>
            </th>
            <td>
              <code>{inbox.url}</code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function App() {
  const [inboxList, setInboxList] = useState<InboxList>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    void inboxApi.listInboxes().then(
      ({ data }) => {
        if (!ignore) setInboxList({ status: 'ready', inboxes: data });
      },
      () => {
        if (!ignore) setInboxList({ status: 'error' });
      },
    );

    return () => {
      ignore = true;
    };
  }, [loadAttempt]);

  const refreshInboxList = useCallback(() => {
    setInboxList({ status: 'loading' });
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  const inboxListContext: InboxListContext = { inboxList, refreshInboxList };

  return (
    <>
      <header className="app-header">
        <Logo variant="tile" size={36} />
        Hookspector
      </header>
      <div className="dashboard-layout">
        <aside className="inbox-sidebar">
          <nav aria-label="Inboxes">
            <NavLink to="/" end>
              All inboxes
            </NavLink>
            <hr />
            <SidebarInboxList inboxList={inboxList} />
          </nav>
        </aside>
        <main className="dashboard-main">
          <Outlet context={inboxListContext} />
        </main>
      </div>
    </>
  );
}

export function Dashboard() {
  const { inboxList, refreshInboxList } = useOutletContext<InboxListContext>();
  const navigate = useNavigate();
  const createDialog = useRef<HTMLDialogElement>(null);
  const [inboxName, setInboxName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const trimmedName = inboxName.trim();

  function openCreateDialog() {
    const dialog = createDialog.current;
    if (!dialog) return;

    setInboxName('');
    setCreateError('');
    dialog.showModal();
  }

  async function submitCreateInbox(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating || trimmedName.length === 0) return;

    setIsCreating(true);
    setCreateError('');
    let id: string;
    try {
      const createdInbox = await inboxApi.createInbox(trimmedName);
      id = createdInbox.id;
    } catch (error) {
      setCreateError(
        error instanceof InboxNameConflictError
          ? error.message
          : 'Could not create the inbox. Try again.',
      );
      return;
    } finally {
      setIsCreating(false);
    }

    refreshInboxList();
    createDialog.current?.close();
    void navigate(inboxPath(id));
  }

  return (
    <>
      <header className="dashboard-header">
        <h1>All inboxes</h1>
        <button className="primary-button" type="button" onClick={openCreateDialog}>
          Create inbox
        </button>
      </header>
      <DashboardInboxList inboxList={inboxList} refreshInboxList={refreshInboxList} />
      <dialog
        ref={createDialog}
        className="create-inbox-dialog"
        aria-labelledby="create-inbox-title"
        onCancel={(event) => {
          if (isCreating) event.preventDefault();
        }}
      >
        <h2 id="create-inbox-title">Create inbox</h2>
        <form method="dialog" onSubmit={(event) => void submitCreateInbox(event)}>
          <label htmlFor="inbox-name">Inbox name</label>
          <input
            id="inbox-name"
            name="name"
            type="text"
            required
            maxLength={100}
            readOnly={isCreating}
            value={inboxName}
            onChange={(event) => setInboxName(event.currentTarget.value)}
          />
          {createError && (
            <p className="create-inbox-error" role="alert">
              {createError}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={isCreating}
              onClick={() => createDialog.current?.close()}
            >
              Cancel
            </button>
            <button
              className="primary-button"
              type="submit"
              disabled={isCreating || trimmedName.length === 0}
            >
              {isCreating ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default App;
