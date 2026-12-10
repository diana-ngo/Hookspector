# HookSpector flow

```mermaid
flowchart TD
  HTML["client/index.html"] --> Main["main.tsx and router"]
  HTML --> Favicon["public/favicon.svg"]
  Main --> App["App.tsx (layout and dashboard)"]
  Main --> Inbox["InboxDetail.tsx"]
  Main --> Request["RequestDetail.tsx"]
  Main --> Loaders["inboxRoutes.ts (route loaders)"]
  App --> Logo["Logo.tsx"]
  App --> CSS["App.css (shared styles)"]
  Inbox --> Logo
  Inbox --> Loaders
  App --> API["configuredInboxApi.ts"]
  Inbox --> API
  Loaders --> API
  API --> Mock["mockInboxApi.ts and mock-data.json"]
  API --> Live["liveInboxApi.ts"]
  Live --> Server["server/src/index.ts and API routes"]
  Server --> Capture["Capture routes and store"]
  Server --> DB["PostgreSQL and MongoDB"]
  Capture --> DB
  Capture --> Events["Realtime broadcast and connection registry"]
  Events --> Live
```

## Last change

- Added `client/src/Logo.tsx` for the decorative tile and sidebar mark.
- Updated `client/src/App.tsx`, `client/src/InboxDetail.tsx`, and `client/src/App.css` to place and style the logo in the header, inbox links, and both empty states.
- Added `client/public/favicon.svg` and linked it from `client/index.html`.
- Added `docs/FLOW.md` to document the module flow and logo changes.

```mermaid
flowchart TD
  App["App.tsx (header, inbox links, dashboard empty state)"] --> Logo["Logo.tsx"]
  Inbox["InboxDetail.tsx (request list empty state)"] --> Logo
  App --> CSS["App.css"]
  HTML["client/index.html"] --> Favicon["public/favicon.svg"]
  style App fill:#ffd966,color:#222
  style Inbox fill:#ffd966,color:#222
  style Logo fill:#ffd966,color:#222
  style CSS fill:#ffd966,color:#222
  style HTML fill:#ffd966,color:#222
  style Favicon fill:#ffd966,color:#222
```
