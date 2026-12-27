# FirstStep Internship Portal

A responsive internship board with a persistent SQLite database, an Express REST API, and a validated application flow. The browser app and API are served by the same Node.js process.

## Features

- Responsive, accessible internship listings with keyword, category, and location filters.
- Paginated REST API with server-side search.
- Internship create, read, update, and delete endpoints. Writes require an admin bearer token.
- Validated application submissions persisted in SQLite; duplicate applications by the same email are prevented for each active internship.
- Private, admin-protected application listing.
- SQLite foreign keys, prepared statements, WAL mode, and indexes.
- Helmet security headers, request-size limits, application rate limiting, structured request logs, and non-sensitive error responses.
- Loading, empty, validation, success, and error states in the UI.
- Automated API regression tests using Node’s built-in test runner.

## Technology

- Frontend: HTML, CSS, vanilla JavaScript, Fetch API
- Backend: Node.js 20+, Express
- Database: SQLite via `better-sqlite3`
- Tests: `node:test` and Fetch API

## Project layout

```text
backend/       Express app, server, database connection, validation
database/      SQLite schema and optional sample data
frontend/      Accessible responsive web application
tests/         API regression tests
.env.example   Local configuration template
```

## Run locally in VS Code

1. Install Node.js 20 or newer. Open this folder in VS Code and open **Terminal → New Terminal**.
2. Install project dependencies:

   ```sh
   npm install
   ```

3. Copy `.env.example` to `.env`. Set `ADMIN_API_TOKEN` to a long, unique secret. The portal can be browsed without it, but internship management and application-list endpoints remain disabled until it is set.
4. Add sample opportunities (safe to run more than once; it will not duplicate or overwrite existing records):

   ```sh
   npm run seed
   ```

5. Start the server:

   ```sh
   npm run dev
   ```

6. Visit [http://localhost:3000](http://localhost:3000). Stop the development server with **Ctrl+C**.

The database is created automatically at `database/internships.sqlite`. Set `DB_PATH` to use another persistent location. Do not commit the database or `.env`.

## REST API

All responses use JSON except successful `DELETE`, which returns `204 No Content`. Validation errors return `400` with field-specific details. Management endpoints require `Authorization: Bearer <ADMIN_API_TOKEN>`.

### Public endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Database-backed health check |
| `GET` | `/api/filters` | Available active categories and locations |
| `GET` | `/api/internships` | Search and paginate active opportunities |
| `GET` | `/api/internships/:id` | Read one active opportunity |
| `POST` | `/api/applications` | Submit an application (rate limited) |

`GET /api/internships` accepts `q`, `category`, `location`, `page` (default `1`), and `limit` (default `9`, maximum `50`). The response contains `items` and `pagination` (`page`, `limit`, `total`, `totalPages`). Search matches title, company, location, category, and description.

Example:

```sh
curl "http://localhost:3000/api/internships?q=design&location=Remote&page=1&limit=9"
```

Application JSON:

```json
{
  "internshipId": 1,
  "name": "Jordan Lee",
  "email": "jordan@example.com",
  "phone": "+1 555 555 0100",
  "coverLetter": "I am excited to learn and contribute."
}
```

Applications are retained with a snapshot of the internship title and company if an internship is later deleted. Applicant email addresses are normalized to lowercase. A duplicate email for the same internship returns `409`.

### Admin endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/internships` | Create an internship |
| `PUT` | `/api/internships/:id` | Replace an internship |
| `DELETE` | `/api/internships/:id` | Delete an internship |
| `GET` | `/api/applications` | Read private applicant records, paginated |

Internship create/update JSON requires `title`, `company`, `location`, `category`, `stipend`, `duration`, and `description`. `deadline` (`YYYY-MM-DD`) and `applicationUrl` (HTTPS only) are optional. `PUT` expects the full internship object, not a partial update. Application listing accepts `page` (default `1`) and `limit` (default `25`, maximum `100`).

Example (PowerShell):

```powershell
$headers = @{ Authorization = "Bearer $env:ADMIN_API_TOKEN"; "Content-Type" = "application/json" }
$body = @{
  title = "Design Intern"; company = "Example Co"; location = "Remote"
  category = "Design"; stipend = "$1500/month"; duration = "12 weeks"
  description = "Help the product design team."
} | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:3000/api/internships -Method Post -Headers $headers -Body $body
```

## Testing and regression checks

Run the API test suite:

```sh
npm test
```

The tests use a temporary SQLite database and cover health checks, admin authorization, input validation, filtered/paginated search, application persistence and duplicate rejection, and internship update/delete behavior. They do not modify the local or production database.

For a quick manual regression check, start the app and confirm:

1. The homepage loads and the listing, search and filter controls work at desktop and mobile widths.
2. `GET /api/health` returns `{"status":"ok", ...}`.
3. Submitting an application shows success; submitting the same email to that internship again shows the duplicate message.
4. Refreshing the app preserves internships and submitted applications.

## Deployment

This is a same-origin app: deploy the Node service and its static frontend together. For example, on Render:

1. Push the project to a GitHub repository and create a **Web Service** connected to that repository.
2. Set build command to `npm ci` and start command to `npm start`.
3. Add environment variables `NODE_ENV=production` and `ADMIN_API_TOKEN` (generate a unique, high-entropy secret). Do not use the example token.
4. Attach a persistent disk to the service and set `DB_PATH` to a file on that disk, for example `/var/data/internships.sqlite`. SQLite data on an ephemeral deployment filesystem is lost on redeploy/restart; do not use a shared network filesystem for SQLite.
5. Deploy, open the service URL, and verify `/api/health`. Run the test suite locally before each release. Back up the SQLite file using the host’s supported persistent-disk procedure.

The service binds to the host-provided `PORT`. Use HTTPS at the deployment host and keep the admin token and database backups private. If deploying to a platform without a persistent local disk, migrate the database to a managed database before launch.

## GitHub submission

No GitHub repository or deployment account was present in the inspected project folder, so a submission URL cannot be created from this workspace alone. To prepare one: create an empty GitHub repository, then in this folder run `git init`, `git add .`, `git commit -m "Build internship portal"`, add the repository as `origin`, and push the branch. Keep `.env`, `node_modules`, and the SQLite database out of the commit. Share the resulting repository URL (and your preferred hosting provider) to continue with repository setup or deployment troubleshooting.
