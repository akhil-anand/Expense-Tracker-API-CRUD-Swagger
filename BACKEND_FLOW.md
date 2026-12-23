# Expense Tracker backend

[Express](src/app.js) parses JSON bodies up to 16 KB and mounts the [expense router](src/modules/expense/expense.routes.js) at `/expenses`. Swagger UI and the OpenAPI document are served separately.

## Expense request flow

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

The [controller](src/modules/expense/expense.controller.js) sends HTTP responses. The [service](src/modules/expense/expense.service.js) validates writes, detects missing expenses and computes overall totals. The [repository](src/modules/expense/expense.repository.js) binds query values to SQL parameters. The [error middleware](src/common/middleware/error.middleware.js) returns JSON errors and hides internal failure details.

## How a summary request works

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

The list and summary use the same inclusive date filters. With no matches, the summary returns zero for both count and totalMinor and an empty byCategory array.
