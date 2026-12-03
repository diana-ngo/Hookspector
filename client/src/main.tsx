import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import App, { Dashboard } from './App.tsx';
import InboxDetail from './InboxDetail';
import { loadInbox, loadRequestDetail } from './inboxRoutes';
import RequestDetail from './RequestDetail';

const router = createBrowserRouter([
  {
    path: '/',
    Component: App,
    hydrateFallbackElement: <p role="status">Loading inbox…</p>,
    children: [
      { index: true, Component: Dashboard },
      {
        path: 'inboxes/:inboxId',
        children: [
          { index: true, Component: InboxDetail, loader: loadInbox },
          { path: 'requests/:requestId', Component: RequestDetail, loader: loadRequestDetail },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
