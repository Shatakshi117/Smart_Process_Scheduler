# Smart Process Scheduler

**A Database-Integrated CPU Scheduling Analysis System**

Smart Process Scheduler is an educational web application for entering process details, simulating CPU scheduling algorithms, visualizing their execution through a Gantt chart, comparing scheduling performance, and storing experiment history in a MySQL database.

The project connects Operating Systems concepts (CPU scheduling) with DBMS concepts (relational tables, primary and foreign keys, database queries, transactions, and persistent history).

---

## Features

- **Process management:** Add, view, edit, and delete processes within an experiment.
- **Process sets / experiments:** Processes are grouped into a process set. The frontend creates an experiment automatically and remembers its active ID in browser `localStorage`.
- **CPU scheduling simulation:** Run FCFS, SJF, Priority Scheduling, and Round Robin.
- **Scheduling metrics:** Calculate Completion Time (CT), Turnaround Time (TAT), Waiting Time (WT), average TAT, and average WT.
- **Gantt chart:** Display the CPU execution sequence and time intervals.
- **Algorithm comparison:** Run all four algorithms against the same process set and compare average waiting and turnaround times.
- **Recommendation:** Recommend the algorithm with the lowest average waiting time; use average turnaround time to break a tie.
- **Scheduling history:** Save each scheduling run and its process-wise results in MySQL, then view previous experiment summaries.
- **History preservation:** A deleted process can remain represented in old results through its saved process-name snapshot.
- **Day and night themes:** Switch the interface between light and dark display modes.

## Scheduling Algorithms

| Algorithm | Scheduling type | Selection rule |
|---|---|---|
| First Come First Serve (FCFS) | Non-preemptive | Processes are selected by arrival order. |
| Shortest Job First (SJF) | Non-preemptive | Select the available process with the shortest burst time. |
| Priority Scheduling | Non-preemptive | Select the available process with the highest priority. A smaller priority number represents a higher priority. |
| Round Robin (RR) | Preemptive | Give each ready process a time slice based on the configured time quantum; unfinished processes return to the ready queue. |

For SJF and Priority Scheduling, ties are resolved using earlier arrival time and then the original process order.

### Scheduling metrics

For each process, the application calculates:

- **Completion Time (CT):** Time at which the process finishes execution.
- **Turnaround Time (TAT):** `CT - Arrival Time`.
- **Waiting Time (WT):** `TAT - Burst Time`.

The application also calculates average waiting time and average turnaround time across the processes in the run.

### Comparison and recommendation rule

The Compare All Algorithms feature runs FCFS, SJF, Priority Scheduling, and Round Robin on the same active process set. A time quantum is required for the Round Robin run.

The recommendation follows this order:

1. Lowest average waiting time.
2. If average waiting times are tied, lowest average turnaround time.
3. If both values are tied, all tied algorithms are shown as recommendations.

Each algorithm is sent as a separate scheduling request. Therefore, a successful comparison normally creates four individual scheduling-run records in history.

---

## System Architecture

The frontend sends HTTP requests containing JSON data to the Express backend. The backend validates requests, retrieves process data from MySQL, executes the selected scheduling algorithm, calculates metrics, saves the run and its process-wise results, and returns the result to the browser.

```mermaid
flowchart TD
    U[User] --> UI[Frontend: HTML, CSS, JavaScript]
    UI -->|HTTP requests / JSON| API[Node.js + Express API]

    API --> ROUTES[API Routes and Controllers]
    ROUTES --> DB[(MySQL Database)]
    DB -->|Process set and process data| ENGINE[Scheduling Controller]

    ENGINE --> SELECT{Selected algorithm}
    SELECT -->|FCFS| FCFS[FCFS Scheduler]
    SELECT -->|SJF| SJF[SJF Scheduler]
    SELECT -->|Priority| PRIORITY[Priority Scheduler]
    SELECT -->|Round Robin + quantum| RR[Round Robin Scheduler]

    FCFS --> METRICS[Calculate CT, TAT, WT, averages and Gantt timeline]
    SJF --> METRICS
    PRIORITY --> METRICS
    RR --> METRICS

    METRICS --> SAVE[Save scheduling run and process-wise results]
    SAVE --> DB
    DB --> RESPONSE[JSON response]
    RESPONSE --> UI
    UI --> DISPLAY[Results, Gantt chart, comparison and history]
```

## Application Workflow

1. The user opens the application in a browser.
2. The frontend restores the active experiment from `localStorage`. If no valid active experiment exists, it creates a process set when the user first adds a process.
3. Process details are submitted to the backend and stored in the `processes` table.
4. The user selects a scheduling algorithm. For Round Robin, a positive integer time quantum is required.
5. The backend retrieves the processes belonging to the active process set and passes them to the selected scheduling algorithm.
6. The scheduling algorithm returns process-wise completion data and a Gantt timeline. The controller calculates and saves the run summary and process-wise results.
7. The frontend displays the result table, average metrics, and Gantt chart. The History page lists saved runs.
8. Compare All Algorithms sends a scheduling request for each of the four algorithms and displays their average metrics and recommendation.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | HTML5 | Application structure and forms |
| Frontend | CSS3 | Layout, responsive styling, and themes |
| Frontend | Vanilla JavaScript | UI interactions, validation, API requests, and result rendering |
| Backend | Node.js | JavaScript runtime |
| Backend | Express 5 | HTTP server, middleware, and REST API routes |
| Database | MySQL / InnoDB | Persistent storage for process sets, processes, scheduling runs, and results |
| Database connector | `mysql2` | Promise-based MySQL connection pool and queries |
| Configuration | `dotenv` | Loads database settings from `backend/.env` |
| Middleware | `cors` | Configures cross-origin browser requests |
| Development | `nodemon` | Restarts the backend when server files change |

---

## Project Structure

```text
Smart-Process-Scheduler/
│
├── backend/
│   ├── config/
│   │   └── db.js                       # MySQL connection pool and environment loading
│   │
│   ├── controllers/
│   │   ├── historyController.js        # Scheduling history and result retrieval
│   │   ├── processController.js        # Process CRUD operations
│   │   ├── processSetController.js     # Process-set CRUD operations
│   │   └── schedulingController.js    # Runs algorithms and saves results
│   │
│   ├── routes/
│   │   ├── historyRoutes.js            # /api/history routes
│   │   ├── processRoutes.js            # /api/processes routes
│   │   ├── processSetRoutes.js         # /api/process-sets routes
│   │   └── schedulingRoutes.js         # /api/scheduling routes
│   │
│   ├── scheduling-algos/
│   │   ├── fcfs.js                     # First Come First Serve
│   │   ├── sjf.js                      # Shortest Job First
│   │   ├── priority.js                 # Priority Scheduling
│   │   └── roundRobin.js               # Round Robin
│   │
│   ├── .env                            # Local database configuration (not committed)
│   ├── package.json                    # Backend dependencies and scripts
│   ├── package-lock.json               # Locked dependency versions
│   ├── server.js                       # Express server and API registration
│   └── Test.js                         # Manual scheduling-algorithm console demo
│
├── database/
│   └── schema.sql                      # Database and table definitions
│
├── frontend/
│   ├── index.html                      # Application pages and forms
│   ├── script.js                       # Frontend logic and API integration
│   └── style.css                       # Application styling and themes
│
├── .gitignore
└── README.md
```

---

## Database Design

The project uses four relational tables.

| Table | Purpose | Important columns |
|---|---|---|
| `process_sets` | Stores experiment/process-set information. | `process_set_id` (PK), `set_name`, `created_at` |
| `processes` | Stores the input details of each process. | `process_id` (PK), `process_set_id` (FK), `process_name`, `arrival_time`, `burst_time`, `priority` |
| `scheduling_runs` | Stores one execution of a scheduling algorithm. | `run_id` (PK), `process_set_id` (FK), `algorithm`, `time_quantum`, `average_waiting_time`, `average_turnaround_time`, `created_at` |
| `scheduling_results` | Stores the result for each process in a scheduling run. | `result_id` (PK), `run_id` (FK), `process_id` (nullable FK), `process_name`, `completion_time`, `turnaround_time`, `waiting_time` |

`process_name` in `scheduling_results` is a snapshot of the process name at the time of scheduling. The `process_id` reference is nullable and uses `ON DELETE SET NULL`, allowing the original process to be deleted without removing its saved result. The saved process name and metrics remain available for historical records.

```mermaid
erDiagram
    PROCESS_SETS ||--o{ PROCESSES : contains
    PROCESS_SETS ||--o{ SCHEDULING_RUNS : groups
    SCHEDULING_RUNS ||--|{ SCHEDULING_RESULTS : stores
    PROCESSES o|--o{ SCHEDULING_RESULTS : "optional process reference"

    PROCESS_SETS {
        INT process_set_id PK
        VARCHAR set_name
        TIMESTAMP created_at
    }
    PROCESSES {
        INT process_id PK
        INT process_set_id FK
        VARCHAR process_name
        INT arrival_time
        INT burst_time
        INT priority
    }
    SCHEDULING_RUNS {
        INT run_id PK
        INT process_set_id FK
        VARCHAR algorithm
        INT time_quantum
        DECIMAL average_waiting_time
        DECIMAL average_turnaround_time
        TIMESTAMP created_at
    }
    SCHEDULING_RESULTS {
        INT result_id PK
        INT run_id FK
        INT process_id FK
        VARCHAR process_name
        INT completion_time
        INT turnaround_time
        INT waiting_time
    }
```

### Important database relationships

- One process set can contain multiple processes.
- One process set can have multiple scheduling runs.
- One scheduling run stores multiple process-wise results.
- A result can retain its saved process name even when its original process record is deleted.
- A process set with saved scheduling runs cannot be deleted because the runs reference it.

---

## Getting Started

### Prerequisites

Install or have the following available on your computer:

- **Node.js 18 or newer**. Node.js includes npm; npm is used to install backend packages.
- **MySQL Server** running locally.
- **MySQL Workbench** (recommended) or another MySQL client to execute the schema.
- **Git** to clone the repository.

Check that Node.js and npm are installed:

```bash
node --version
npm --version
```

### 1. Clone the repository

```bash
git clone https://github.com/Shatakshi117/Smart_Process_Scheduler.git
cd Smart_Process_Scheduler
```

### 2. Create the database and tables

1. Open MySQL Workbench and connect to your local MySQL Server.
2. Open `database/schema.sql` from the project folder.
3. Execute the complete SQL script.
4. Confirm that the database `smart_process_scheduler` and its four tables were created:
   - `process_sets`
   - `processes`
   - `scheduling_runs`
   - `scheduling_results`

The schema creates the database if it does not already exist. It defines the tables and their primary-key, foreign-key, and check constraints. Running this schema is intended for initial setup; it does not migrate an already-existing table structure.

### 3. Configure the database connection

Create a file named `.env` inside the `backend` folder:

```text
backend/.env
```

Add the following variables and replace the example values with your local MySQL credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_process_scheduler
DB_PORT=3306
```

The backend reads these variables from `backend/.env`. Do not commit this file or share real database passwords. The repository `.gitignore` excludes `.env` files.

### 4. Install backend dependencies

Open a terminal in the project folder and run:

```bash
cd backend
npm install
```

**Current repository setup note:** `backend/server.js` imports the `cors` package, but the project snapshot used to prepare this README does not list `cors` in `backend/package.json` or `backend/package-lock.json`. Until that dependency is added to the project manifest, run the following once in the `backend` folder so the server can start on a clean installation:

```bash
npm install cors
```

This command also adds the dependency to the local package manifest and lockfile. Once the repository dependency declaration is corrected, the separate command will no longer be needed.

### 5. Start the backend and frontend

From the `backend` folder, run:

```bash
npm run dev
```

The Express server starts at:

```text
http://localhost:5000
```

The backend also serves the static frontend files from the `frontend` folder. Therefore, **a separate frontend development server is not required** for the standard local setup.

Open this address in your browser:

```text
http://localhost:5000
```

To stop the server, press `Ctrl + C` in the terminal.

### 6. Verify the server and database connection

Open these URLs in a browser:

| URL | Expected purpose |
|---|---|
| `http://localhost:5000/api/health` | Confirms that the Express API is running. |
| `http://localhost:5000/api/db-health` | Confirms that the backend can connect to MySQL and reports the selected database. |

The database health endpoint should return a successful response with `smart_process_scheduler` as the database name.

---

## Running the Application

1. Open `http://localhost:5000`.
2. Navigate to **Process Input**.
3. Enter a process ID/name, arrival time, burst time, and priority when required. Add the process. The application creates or restores the active experiment process set automatically.
4. Select the scheduling algorithm you want to execute.
5. For Round Robin, enter a positive integer time quantum.
6. Click **Run Scheduling**.
7. Open **Results** to view process-wise metrics, average waiting time, average turnaround time, and the Gantt chart.
8. Open **Comparison** to run all four algorithms against the same process set. Enter the Round Robin quantum for the comparison.
9. Open **History** to view previously saved scheduling runs.

### Process ID note

The process ID shown in the user interface (for example, `P1`) is stored in the database as `process_name`. The database column `process_id` is a separate auto-incrementing numeric primary key used internally for relationships.

### Priority note

A smaller numeric priority value means a higher priority. When a process is added without entering a priority value, the frontend currently uses `1` as the default. Set or edit priority values before running Priority Scheduling or comparing algorithms if different priority levels are intended.

---

## API Reference

All API routes are prefixed with `/api` and exchange JSON data.

### Process Sets

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/process-sets` | Create a process set. |
| `GET` | `/api/process-sets` | Retrieve all process sets. |
| `GET` | `/api/process-sets/:id` | Retrieve one process set. |
| `PUT` | `/api/process-sets/:id` | Update a process-set name. |
| `DELETE` | `/api/process-sets/:id` | Delete a process set, if it has no protected scheduling history. |

Example request body:

```json
{
  "set_name": "Operating Systems Experiment 1"
}
```

### Processes

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/processes` | Add a process to a process set. |
| `GET` | `/api/processes?process_set_id=1` | Retrieve processes belonging to a process set. |
| `GET` | `/api/processes/:id` | Retrieve one process by its database ID. |
| `PUT` | `/api/processes/:id` | Update process details, including priority. |
| `DELETE` | `/api/processes/:id` | Delete a process while retaining saved scheduling results. |

Example request body:

```json
{
  "process_set_id": 1,
  "process_name": "P1",
  "arrival_time": 0,
  "burst_time": 5,
  "priority": 1
}
```

### Scheduling

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/scheduling/run` | Execute one scheduling algorithm and save the run and process-wise results. |

Example Round Robin request:

```json
{
  "process_set_id": 1,
  "algorithm": "ROUND_ROBIN",
  "time_quantum": 2
}
```

Supported `algorithm` values:

- `FCFS`
- `SJF`
- `PRIORITY`
- `ROUND_ROBIN`

For FCFS, SJF, and Priority Scheduling, send `time_quantum` as `null`. Round Robin requires a positive integer `time_quantum`.

### Scheduling History

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/history` | Retrieve summaries of all saved scheduling runs. |
| `GET` | `/api/history/:runId` | Retrieve one scheduling-run summary. |
| `GET` | `/api/history/:runId/results` | Retrieve process-wise results for one run. |

The current History page displays run summaries. The individual-run and process-result endpoints are available through the backend API.

### Health Checks

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Check whether the API is running. |
| `GET` | `/api/db-health` | Check the MySQL connection. |

---

## Backend Scripts

Run these commands from the `backend` directory:

| Command | Description |
|---|---|
| `npm install` | Install packages listed in `package.json`. |
| `npm run dev` | Start the backend with Nodemon. |
| `npm start` | Start the backend with Node.js. |
| `node Test.js` | Run the manual console demonstration of the four scheduling algorithms. |

An automated test suite is not currently configured: the `npm test` entry in the current `package.json` is still the default placeholder.

---

## Current Scope and Limitations

- The application is designed as a local educational CPU scheduling simulator, not a production operating-system scheduler.
- Scheduling supports a maximum of 20 processes per run. The scheduling endpoint enforces this limit; process creation does not currently enforce it at insertion time.
- Duplicate process-name checking is currently performed in the frontend. The backend does not yet enforce the same duplicate check for direct API requests.
- The idle-segment identifier returned by the scheduling algorithms is currently `"IDLE"`; the scheduling controller's Gantt-label mapping still checks for `null`. Idle labels in the Gantt response may therefore need a correction.
- Algorithm comparison currently makes four sequential scheduling requests. If a later request fails, successful earlier runs may already have been saved in history.
- The CORS configuration currently allows the origin `http://127.0.0.1:5500`. The recommended setup in this README serves the frontend and backend together from `http://localhost:5000`. If the frontend is launched through another development-server URL, its origin must be allowed by the backend CORS configuration.
- The frontend API base URL is currently set to `http://localhost:5000/api`, so the application is configured for local development.
- The application does not currently include user accounts or authentication.

These notes describe the code snapshot used to prepare this README. Update this section as the listed integration issues are resolved.

---

## Security and Configuration Notes

- Keep `backend/.env` out of version control. Do not publish database credentials.
- Use a dedicated local MySQL account where possible instead of sharing administrator credentials.
- The application is currently configured for local development and has no authentication or authorization layer. Do not expose it as a public service without additional security work.
- CORS is configured in `backend/server.js`; only the intended frontend origin should be allowed when the application is run across different local ports.

---

## Contributing

1. Fetch the latest changes from the shared repository.
2. Create or switch to a feature branch rather than making experimental changes directly on `main`.
3. Make one focused change at a time.
4. Test the frontend, backend, database interaction, and affected scheduling behaviour.
5. Commit the changes with a clear message and push the feature branch.
6. Open a Pull Request into `main` and describe the change and the tests performed.

---

## Project Repository

[Smart Process Scheduler on GitHub](https://github.com/Shatakshi117/Smart_Process_Scheduler)
