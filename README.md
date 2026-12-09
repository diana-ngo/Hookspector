# Hookspector

Hookspector is a web service that lets you create unique webhook endpoints (Bins) to capture, store, and inspect incoming HTTP requests through a simple dashboard.

## Preview

<img src="assets/all_inboxes.png" alt="All inboxes" width="32%"/> <img src="assets/create_inbox.png" alt="Create an inbox" width="32%"/> <img src="assets/empty_inbox.png" alt="New inbox with its endpoint URL" width="32%"/>

<img src="assets/inbox_with_request.png" alt="Inbox with a captured request" width="49%"/> <img src="assets/request_detail.png" alt="Request details" width="49%"/>

## Features

- Create a named Bin with its own unique capture URL.
- See a list of all Bins.
- Capture HTTP `POST` requests sent to a Bin's capture URL (`/capture/<bin-id>`), up to 1 MB per body.
- View details of each Captured Request, including:
  - HTTP method, URL, and source IP
  - Content type and body size
  - Time received
  - Headers
  - Body (JSON bodies are pretty-printed)
- See new requests appear in the dashboard live, without refreshing the page.
- Copy a Bin's capture URL with a single click.

### Implementation Details

- Front end is a single-page app built with React + TypeScript + [Vite](https://vite.dev/) and [React Router](https://reactrouter.com/).
- Back end is implemented with [Express](https://expressjs.com/) and TypeScript.
- Bin and request metadata are stored in PostgreSQL.
- Request bodies are stored in MongoDB.
- Live updates are pushed to the dashboard with Server-Sent Events.

For background on key design choices, see the [architecture decision records](docs/adr) and the [glossary](GLOSSARY.md).

## Configuration

### Server

Create a `.env` file in the `server` directory based on `server/.env_sample`:

```env
# Port the backend server will run on
PORT=3000

# PostgreSQL connection string
POSTGRES_URL=postgresql://dbuser:secretpassword@localhost:5432/hookspector

# MongoDB connection string
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority

# Comma-separated origins allowed to call the API
CORS_ORIGINS=http://localhost:5173

# Optional. Public address used to build capture URLs (<base>/capture/<id>).
# Defaults to http://localhost:$PORT. No trailing slash.
# PUBLIC_BASE_URL=https://your-domain.example
```

### Client

Create a `.env` file in the `client` directory based on `client/.env.sample`:

```env
# Backend origin. The client adds /api to its request paths.
VITE_API_BASE_URL=http://localhost:3000

# Uncomment to use the in-memory mock instead of the real backend.
# VITE_USE_MOCK=true
```

💡**Note:** Make sure PostgreSQL and MongoDB are running and reachable with the connection strings above. Create the Postgres tables once with:

```bash
psql "$POSTGRES_URL" -f server/src/db/schema.sql
```

## Installation

Start the server:

```bash
cd server
npm install
npm run dev      # or: npm start
```

In a second terminal, start the client:

```bash
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

### Try it out

Create a Bin in the dashboard, copy its capture URL, and send it a request:

```bash
curl -X POST http://localhost:3000/capture/<bin-id> \
  -H "Content-Type: application/json" \
  -d '{"hello": "world"}'
```

The request shows up in the Bin's request list right away.

### Dependencies

- [`node`](https://nodejs.org/) v22.18 or later (the server runs TypeScript directly)
- [`npm`](https://github.com/npm/cli)
- [`postgresql`](https://www.postgresql.org/download/)
- [`mongodb`](https://www.mongodb.com/docs/manual/administration/install-community/) (or a MongoDB Atlas cluster)
