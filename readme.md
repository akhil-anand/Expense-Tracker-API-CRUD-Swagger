# Expense Tracker API

A local, single-user Express 5 API with SQLite storage and interactive Swagger documentation. Use Node.js 24 or newer. No separate database server or Docker setup is needed.

## Run locally

From this directory in PowerShell, run

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

Open [Swagger UI](http://127.0.0.1:3000/docs/) or download the [OpenAPI definition](http://127.0.0.1:3000/openapi.json). Use `npm.cmd run dev` for automatic restarts.

The server listens on loopback only. Set `PORT` to change the port or `DB_PATH` to change the default database file (`expenses.sqlite` in the working directory). Tests use isolated in-memory databases. The API has no authentication.

## Try it

Run these commands in a second PowerShell window. Use one currency for the entire database. Store amounts as positive integers in the smallest currency unit. For example, INR 125.50 is 12550 paise.

```powershell
$url = 'http://127.0.0.1:3000/expenses'
$body = @{ amountMinor = 12550; category = 'Food'; date = '2026-12-21'; note = 'Lunch' } | ConvertTo-Json
$expense = Invoke-RestMethod $url -Method Post -ContentType application/json -Body $body
Invoke-RestMethod "$url/$($expense.id)"
Invoke-RestMethod "$url/summary?from=2026-12-01&to=2026-12-31&category=food"
```

## Routes

| Method | Path | Result |
| --- | --- | --- |
| POST | /expenses | Create an expense (201) |
| GET | /expenses | List expenses by date and ID descending |
| GET | /expenses/summary | Return count, totalMinor and byCategory |
| GET | /expenses/{id} | Read one expense |
| PATCH | /expenses/{id} | Update one or more fields |
| DELETE | /expenses/{id} | Delete an expense (204) |

Both list and summary accept optional `category`, `from` and `to` filters. Dates use YYYY-MM-DD and both bounds are inclusive. Categories are trimmed and lowercased.

Creation requires `amountMinor` (1 to 1,000,000,000), `category` (up to 60 characters) and `date`. The optional `note` accepts up to 500 characters. Invalid fields return 400 and missing records return 404 with a JSON error message.

## Configuration

The start and dev scripts load an optional root `.env` file. To customize the defaults, copy `.env.example` to `.env` and edit it. Existing shell variables take precedence. Set `PORT` to an integer from 1 through 65535. Relative database paths resolve from the working directory.

## Project structure

- `src/server.js` starts the listener. `src/app.js` mounts modules, Swagger UI and shared middleware.
- `src/config/` reads environment settings and opens SQLite connections.
- `src/modules/expense/` owns the schema, repository, service, controller, routes, middleware, validator and JSDoc interfaces. Each file follows the pattern `expense.<role>.js`. The module entry point connects these components.
- `src/common/` contains AppError, shared middleware and utilities.
- `src/docs/swagger.js` defines the OpenAPI specification.
- `tests/` contains API integration and configuration tests.

## Docker

With Docker running, use `docker compose up --build --wait` from the repository root. Open http://127.0.0.1:3000/docs/ or use the host port selected by `PORT`. Run `docker compose down` to stop the API and retain its data.

The container listens on all internal interfaces. Compose publishes the port only on the local machine because the API has no authentication. Native Node.js runs default to `HOST=127.0.0.1`.

Compose creates a separate SQLite database at `/data/expenses.sqlite` in the named `expense-data` volume. The image excludes the local database and environment files. The local database is not copied into the volume. Removing the volume deletes its expenses.

## GitHub Actions

Pushes and pull requests targeting main run the Node.js tests via `.github/workflows/ci.yml`. Pushes to other branches also run tests. After tests pass, the reusable `docker-publish.yml` workflow builds the image and waits for the expense summary endpoint to return a successful response.

Only pushes to `main` publish the tested image to `ghcr.io/akhil-anand/expense-tracker-api-crud-swagger` with both the full commit SHA and `latest` tags. The publishing job uses the automatic GitHub token with package write access. Repository and organization settings must permit package publishing. Publishing stores an image without deploying a live API.
