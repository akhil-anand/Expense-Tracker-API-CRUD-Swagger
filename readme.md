# Expense Tracker API

Record expenses, correct entries, and see how much you spent in each category over a date range. This single-user REST API uses **Node.js 24**, **Express 5**, and **SQLite**. Swagger UI lets you try every endpoint in a browser.

For example, you can use the same December filters to list individual purchases with `GET /expenses` and calculate category totals with `GET /expenses/summary`.

**Keep the API private.** Anyone who can reach it can read, change, and delete expenses. Both setup options below expose the API on your computer's loopback address by default.

[Quick start](#quick-start) | [Example](#record-and-summarize-expenses) | [API reference](#api-reference) | [Backend flow](#backend-flow) | [GitHub Actions](#github-actions)

## Quick start

Choose one option and run the commands from the repository root. Both options use port 3000 by default.

### Option A - Node.js

Install Node.js 24 or newer. SQLite is built into Node.js, so you can start without a separate database server.

```powershell
npm.cmd ci
npm.cmd start
```

These commands use PowerShell. On macOS or Linux, use `npm` in place of `npm.cmd`. For automatic restarts during development, use `npm.cmd run dev`.

### Option B - Docker Compose

Start Docker Desktop or Docker Engine with Compose installed, then run

```sh
docker compose up --build --wait
```

Compose waits for the expense summary endpoint to respond successfully. To inspect startup problems, run `docker compose logs api`. To stop the API while keeping its data, run `docker compose down`.

### Check the API

Open [Swagger UI](http://127.0.0.1:3000/docs/) and expand **GET /expenses/summary**. Select **Try it out**, then **Execute**. An empty database returns zero expenses, a zero total, and an empty category list. You can also download the [OpenAPI specification](http://127.0.0.1:3000/openapi.json).

## Record and summarize expenses

Use one currency per database. The API stores integer minor units so addition stays exact. For INR, a lunch costing 125.50 rupees becomes `12550` paise. The API does not store a currency code or convert currencies.

In a second PowerShell window, create two expenses and request a monthly summary. **These commands save two records each time you run them.**

```powershell
$url = 'http://127.0.0.1:3000/expenses'
$lunch = @{ amountMinor = 12550; category = 'Food'; date = '2026-12-21'; note = 'Lunch' }
$bus = @{ amountMinor = 3000; category = 'Travel'; date = '2026-12-22'; note = 'Bus' }

$meal = Invoke-RestMethod $url -Method Post -ContentType application/json -Body ($lunch | ConvertTo-Json)
$ride = Invoke-RestMethod $url -Method Post -ContentType application/json -Body ($bus | ConvertTo-Json)

Invoke-RestMethod "$url/summary?from=2026-12-01&to=2026-12-31" | ConvertTo-Json -Depth 4
```

If these are the only December entries, the response shows a total of 155.50 rupees.

```json
{
  "count": 2,
  "totalMinor": 15550,
  "byCategory": [
    { "category": "food", "count": 1, "totalMinor": 12550 },
    { "category": "travel", "count": 1, "totalMinor": 3000 }
  ]
}
```

To correct the lunch amount, check the updated record, and then remove both example entries, use the IDs returned by the two create requests.

```powershell
Invoke-RestMethod "$url/$($meal.id)" -Method Patch -ContentType application/json -Body '{"amountMinor":12000}'
Invoke-RestMethod "$url/$($meal.id)"
Invoke-RestMethod "$url/$($meal.id)" -Method Delete
Invoke-RestMethod "$url/$($ride.id)" -Method Delete
```

## API reference

Send JSON bodies with `Content-Type: application/json`. Replace `{id}` with a positive integer.

| Method | Path | Success |
| --- | --- | --- |
| POST | `/expenses` | 201 with the saved expense and a Location header |
| GET | `/expenses` | 200 with matching expenses, newest date and highest ID first |
| GET | `/expenses/summary` | 200 with count, total and category totals, largest total first |
| GET | `/expenses/{id}` | 200 with one expense |
| PATCH | `/expenses/{id}` | 200 with the updated expense |
| DELETE | `/expenses/{id}` | 204 with an empty body |

### Expense fields

| Field | Required on creation | Rules |
| --- | --- | --- |
| `amountMinor` | Yes | Integer from 1 through 1,000,000,000 |
| `category` | Yes | Up to 60 characters, nonempty after trimming, stored in lowercase |
| `date` | Yes | Valid calendar date in `YYYY-MM-DD` format |
| `note` | No | Up to 500 characters, defaults to an empty string |

PATCH accepts one or more of these fields and preserves omitted values. SQLite assigns the ID. Unknown fields are rejected.

### Filters and errors

Both list and summary accept any combination of `category`, `from`, and `to`. Category matching is exact after trimming and lowercasing. Both date bounds are inclusive. For a single day, set both dates to the same value.

```http
GET /expenses?category=food&from=2026-12-21&to=2026-12-21
GET /expenses/summary?category=food&from=2026-12-21&to=2026-12-21
```

Invalid IDs, unknown filters, reversed date ranges, and invalid bodies return **400**. A valid ID with no matching record returns **404** and the following JSON.

```json
{ "error": "Expense not found" }
```

## Backend flow

Edit the diagrams in [BACKEND_FLOW.md](BACKEND_FLOW.md) and run `npm run docs:generate` to refresh this section.

<!-- BACKEND_FLOW:START -->

### Expense request flow

```mermaid
flowchart TD
    A[Client request] --> B{Express route}
    B -->|POST /expenses| C[Validate expense fields]
    C --> D[(Insert into SQLite)]
    D --> E[201 Created with Location header]
    B -->|GET /expenses or /expenses/summary| F[Validate category and date filters]
    F --> G{Summary requested?}
    G -->|No| H[(Read matching rows newest first)]
    H --> I[200 Expense list]
    G -->|Yes| J[(Count and sum by category)]
    J --> K{Overall total is a safe integer?}
    K -->|Yes| L[200 Summary and category totals]
    K -->|No| M[422 Total out of range]
    B -->|GET, PATCH or DELETE /expenses/:id| N[Validate expense ID]
    N --> O{Method}
    O -->|GET or PATCH| P[(Look up expense)]
    P -->|Missing| Q[404 Expense not found]
    P -->|GET found| R[200 Expense]
    P -->|PATCH found| S[Merge changes and validate]
    S --> T[(Update SQLite)]
    T --> R
    O -->|DELETE| U[(Delete by ID)]
    U -->|No row deleted| Q
    U -->|Row deleted| V[204 No Content]
    C -. Invalid .-> W[400 Bad Request]
    F -. Invalid .-> W
    N -. Invalid .-> W
    S -. Invalid .-> W
```

### How a summary request works

```mermaid
sequenceDiagram
    participant Client
    participant Route as Router and middleware
    participant Controller
    participant Service
    participant Repo as Repository
    participant DB as SQLite
    Client->>Route: GET /expenses/summary?category=Food
    Route->>Route: Validate filters and normalize category
    Route->>Controller: Pass filters
    Controller->>Service: summary(filters)
    Service->>Repo: totals(filters)
    Repo->>DB: Filter rows and group by category
    DB-->>Repo: Count and sum per category
    Repo-->>Service: Category totals
    Service->>Service: Add counts and totals across categories
    Service-->>Controller: count, totalMinor, byCategory
    Controller-->>Client: 200 JSON
```

<!-- BACKEND_FLOW:END -->

The **repository** runs parameterized SQL. The **service** combines the grouped results into the overall summary. The **controller** sends that result as JSON. When validation fails, Express forwards the error to the shared error middleware.

For writes, the service also calls the expense validator. A PATCH first loads the saved row, merges the requested changes, and validates the resulting expense before updating SQLite.

### Where to find the code

| Location | Responsibility |
| --- | --- |
| [Server](src/server.js) and [app](src/app.js) | Start the listener, mount routes and Swagger UI, and register error handling |
| [Expense module](src/modules/expense/expense.module.js) | Initialize the schema and connect the repository, service, controller and router |
| [Routes](src/modules/expense/expense.routes.js) and [middleware](src/modules/expense/expense.middleware.js) | Match endpoints and validate IDs and filters |
| [Controller](src/modules/expense/expense.controller.js) and [service](src/modules/expense/expense.service.js) | Handle HTTP responses and expense operations |
| [Validator](src/modules/expense/expense.validator.js) and [interfaces](src/modules/expense/expense.interface.js) | Validate input at runtime and document data shapes with JSDoc |
| [Repository](src/modules/expense/expense.repository.js) and [schema](src/modules/expense/expense.schema.js) | Query SQLite and define the table and indexes |
| [Shared code](src/common/) and [configuration](src/config/) | Handle application errors, read settings and open the database |
| [Swagger](src/docs/swagger.js) | Define the OpenAPI contract |

## Configuration and persistence

For native runs, copy [.env.example](.env.example) to `.env` if you want to change the defaults. The start and dev scripts load this file. Existing shell variables take precedence.

| Setting | Native Node.js | Docker Compose |
| --- | --- | --- |
| `HOST` | Defaults to `127.0.0.1` | Listens on all container interfaces, published only on host loopback |
| `PORT` | Defaults to 3000, valid range 1 through 65535 | Sets the host port mapped to container port 3000 |
| `DB_PATH` | Defaults to `expenses.sqlite` in the working directory | Fixed at `/data/expenses.sqlite` inside the container |

**Native and Docker runs use separate databases.** If the expense list looks empty after switching, check which database you opened. Compose stores data in the named `expense-data` volume. Removing that volume deletes its records. The [Docker build context](.dockerignore) excludes local SQLite files and environment files.

## Tests

Run `npm.cmd test` after installing dependencies. The [API tests](tests/expense.test.js) use isolated in-memory databases for CRUD, filters, totals, validation, and Swagger. The [configuration tests](tests/environment.test.js) check defaults, overrides, and invalid ports.

## GitHub Actions

```mermaid
flowchart TD
    A[Push to any branch] --> C[Install dependencies and run tests]
    B[Pull request targeting main] --> C
    C -->|Pass| D[Build image and start Compose]
    D --> E[Check GET /expenses/summary]
    E -->|Healthy| F{Push to main?}
    F -->|Yes| G[Publish image to GHCR]
    F -->|No| H[Finish without publishing]
```

[CI](.github/workflows/ci.yml) runs the tests on Node.js 24. The [reusable Docker workflow](.github/workflows/docker-publish.yml) builds the image, checks container health, and stops the test container. A failed test, build, or health check prevents publication.

On a successful push to `main`, the workflow publishes the tested image to GitHub Container Registry at `ghcr.io/akhil-anand/expense-tracker-api-crud-swagger`. It tags the image with both `latest` and the full commit SHA. The publishing job uses the built-in GitHub token and requires package write access.

Publishing makes the image available for a future deployment. The workflow does not start a hosted API.

## Expense commands and queries

```mermaid
flowchart LR
  Commands --> SQLite
  Queries --> ReportBuilder --> SQLite
```

The service separates write commands from read queries (CQRS) while sharing one SQLite database. The report builder combines category, date and amount specifications using bound values. For example, `GET /expenses/summary?category=food&minMinor=500&maxMinor=2500` uses the same inclusive filters as `GET /expenses`. Reports see committed changes immediately and share database capacity with writes.

## Value objects and expense audit trail

```mermaid
flowchart LR
  Request --> ExpenseAmount --> ExpenseDate --> Expenses
  Expenses --> SQLiteTrigger --> Audit
```

Immutable amount and calendar date objects validate inputs before persistence. SQLite records inserts, updates and deletions in the same transaction as the change. For a local investigation, run `SELECT * FROM expense_audit WHERE expenseId = 1 ORDER BY seq`. The audit trail retains amount, category and date after deletion. It excludes note text and is accessible through the database only. The API has no account identity to record. History starts when the triggers are installed.
