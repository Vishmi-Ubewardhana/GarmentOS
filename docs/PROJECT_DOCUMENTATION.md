# GarmentOS Project Documentation

GarmentOS is an apparel-manufacturing ERP and operations intelligence platform. It combines workforce management, attendance, leave, payroll, inventory, procurement, production planning, shop-floor assets, analytics, machine-learning productivity prediction, and an AI operations assistant.

This document describes the current implementation in this repository. Endpoint behavior and permissions are based on the FastAPI routers under `backend/app/routers` and the React application under `frontend/src`.

## 1. System Overview

### Main components

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Axios, Recharts, React Router.
- **Backend:** FastAPI, SQLAlchemy, Pydantic, JWT authentication, Uvicorn.
- **Database:** SQLAlchemy-compatible database configured through `DATABASE_URL`; PostgreSQL is supported and SQLite is used when no URL is configured.
- **ML:** Scikit-learn/joblib pipeline with SHAP explanations for productivity prediction.
- **AI agent:** LangChain tool calling with optional Anthropic Claude integration, deterministic offline fallback, and streamed Server-Sent Events.
- **Knowledge base:** Markdown HR/SOP documents indexed into ChromaDB for policy search.
- **Realtime:** WebSocket broadcasts for attendance and production-entry events.

### Request flow

```mermaid
flowchart LR
    UI[React frontend] -->|JWT HTTP requests| API[FastAPI API]
    UI -->|SSE agent stream| AGENT[AI agent]
    UI -->|WebSocket| WS[Live event feed]
    API --> DB[(Operational database)]
    API --> ML[Productivity model]
    AGENT --> TOOLS[Operational tools]
    TOOLS --> DB
    AGENT --> KB[(ChromaDB knowledge base)]
```

## 2. Repository Structure

```text
backend/
  app/
    main.py                 FastAPI application and router registration
    config.py               Environment configuration
    database.py             SQLAlchemy engine and sessions
    auth/                   JWT and role dependencies
    crud/                   Database operations
    models/                 SQLAlchemy database models
    schemas/                Pydantic request and response contracts
    routers/                HTTP and WebSocket route modules
    services/               ML, realtime aggregation, analytics, and vector search
    agent/                  AI agent, tools, schemas, and response synthesis
    knowledge_base/         HR policies and factory SOPs
    ml/models/              Trained productivity model files
    tests/                  Backend tests
frontend/
  src/
    App.tsx                 Main shell, navigation, auth, and ERP views
    pages/                  Productivity and analytics screens
    components/             Forms, cards, charts, and assistant UI
    services/               Axios API clients
ml/
  datasets/                 Training data
  scripts/                  Training, preprocessing, evaluation, prediction
  notebooks/                Exploration notebooks
docs/
  PROJECT_DOCUMENTATION.md  This document
  AGENT_GUIDE.md            AI agent usage guide
```

## 3. Frontend Features

The main application navigation exposes these areas:

### Operations

- Core manager, HR, storekeeper, and supervisor dashboards.
- Historical CSV reports for production, attendance, and inventory.
- Notifications for low stock, machine breakdowns, and critical defects.

### Workforce

- Worker registry with search and department filtering.
- Create, update, and delete worker profiles.
- Attendance log with single and bulk entry, filtering, and edits.
- Leave application, cancellation, approval, rejection, reports, and department statistics.
- Payroll record management.
- Department and designation management.

### Supply chain

- Inventory item registry and search/filtering.
- Current stock, minimum stock, warehouse, supplier, and transaction history.
- Stock-in, stock-out, adjustment, and return transactions.
- Supplier profiles, active/inactive filtering, search, rating, and soft deletion.
- Purchase orders, purchase-order items, receipts, approvals, rejection, and payments.

### Shop-floor assets

- Products and customer orders.
- Production orders and daily production entries.
- Production dashboard and reports.
- Production lines with worker and machine assignment.
- Defect tracking and defect reports.
- Machine status, maintenance logs, breakdown logs, and asset dashboard.

### ML diagnostics

- Manual productivity prediction from line parameters.
- Realtime line telemetry synchronization.
- Prediction history and actual-result logging.
- Productivity trend, team comparison, and predicted-versus-actual charts.
- SHAP factor analysis and recommendations.
- Analytics dashboard with trends, comparisons, correlations, attendance heatmap, CSV export, and live feed.
- Demand, defect, and attendance prediction menu entries are currently marked as planned/under validation in the UI.

### AI assistant

- Drawer-based AI operations chat.
- Streaming tool progress and response tokens.
- Quick prompts for production, attendance, inventory, and demand questions.
- Separate productivity what-if assistant on the ML screen.

## 4. Authentication and Authorization

### Login

The API issues a JWT containing the user email and role. The frontend stores the token in `localStorage` and sends it as:

```http
Authorization: Bearer <access_token>
```

Supported roles:

- `manager`
- `hr_officer`
- `supervisor`
- `store_keeper`
- `worker`

### Permission conventions

- **Manager:** Full administrative access, including destructive operations and approvals.
- **HR officer:** Workforce, attendance, leave, payroll, and worker administration; no manager-only operations.
- **Supervisor:** Shop-floor production, lines, attendance, and operational views.
- **Store keeper:** Inventory, suppliers, and purchasing operations.
- **Worker:** Own leave and permitted self-service endpoints.

The exact role list for each endpoint is recorded below where it differs from general read access. All protected endpoints require a valid JWT.

## 5. API Reference

Base URL in local development: `http://127.0.0.1:8000`

FastAPI interactive documentation: `GET /docs` and `GET /redoc`.

### Authentication: `/auth`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user account. |
| POST | `/auth/login` | Public | JSON email/password login; returns JWT, role, and email. |
| POST | `/auth/token` | Public | OAuth2 form login; returns JWT. |
| GET | `/auth/me` | Authenticated | Return the current user profile. |

### Workers: `/workers`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/workers/` | Manager, HR | Create a worker. |
| GET | `/workers/` | Manager, HR, Supervisor | List workers with `skip`, `limit`, `search`, and `department`. |
| GET | `/workers/{worker_id}` | Manager, HR, Supervisor | Read one worker. |
| PUT | `/workers/{worker_id}` | Manager, HR | Update a worker. |
| DELETE | `/workers/{worker_id}` | Manager, HR | Delete a worker. |

### Attendance: `/attendance`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/attendance/` | Manager, HR, Supervisor | Create one attendance record. |
| POST | `/attendance/bulk` | Manager, HR, Supervisor | Create multiple attendance records. |
| GET | `/attendance/` | Manager, HR, Supervisor, Store keeper | List/filter attendance by date, status, search, pagination. |
| GET | `/attendance/today` | Manager, HR, Supervisor, Store keeper | Read today's attendance. |
| GET | `/attendance/worker/{worker_id}` | Manager, HR, Supervisor, Store keeper | Read one worker's attendance history. |
| GET | `/attendance/date/{date_val}` | Manager, HR, Supervisor, Store keeper | Read attendance for a date. |
| GET | `/attendance/{attendance_id}` | Manager, HR, Supervisor, Store keeper | Read one attendance record. |
| PUT | `/attendance/{attendance_id}` | Manager, HR, Supervisor | Update attendance. |
| DELETE | `/attendance/{attendance_id}` | Manager, HR, Supervisor | Delete attendance. |

Attendance creation broadcasts `ATTENDANCE_LOGGED` or `BULK_ATTENDANCE_LOGGED` over the WebSocket manager.

### Departments: `/departments`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/departments/` | Manager, HR | Create a department. |
| GET | `/departments/` | Staff | List departments. |
| GET | `/departments/active` | Staff | List active departments. |
| GET | `/departments/search` | Staff | Search departments. |
| GET | `/departments/{department_id}` | Staff | Read department details. |
| GET | `/departments/{department_id}/workers` | Staff | List workers in a department. |
| PUT | `/departments/{department_id}` | Manager, HR | Update a department. |
| DELETE | `/departments/{department_id}` | Manager | Delete a department. |

### Designations: `/designations`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/designations/` | Manager, HR | Create a designation. |
| GET | `/designations/` | Staff | List designations. |
| GET | `/designations/active` | Staff | List active designations. |
| GET | `/designations/department/{department_id}` | Staff | List designations for a department. |
| GET | `/designations/{designation_id}` | Staff | Read designation details. |
| PUT | `/designations/{designation_id}` | Manager, HR | Update a designation. |
| DELETE | `/designations/{designation_id}` | Manager | Delete a designation. |

### Leave: `/leaves`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/leaves/apply` | All users | Apply for leave. Workers are restricted to their own profile. |
| GET | `/leaves/my-leaves` | All users with worker link | Read the current user's leaves. |
| PUT | `/leaves/cancel/{leave_id}` | All users | Cancel a pending leave; workers can cancel only their own. |
| GET | `/leaves/pending` | Manager, HR | List pending leave requests. |
| PUT | `/leaves/{leave_id}/approve` | Manager, HR | Approve a pending leave. |
| PUT | `/leaves/{leave_id}/reject` | Manager, HR | Reject a pending leave. |
| GET | `/leaves/report` | Manager, HR | Filter leave reports by worker, status, and department. |
| GET | `/leaves/today` | All users | List approved leave active today. |
| GET | `/leaves/department-stats` | All users | Count approved leave by department. |
| GET | `/leaves/` | All users | List leaves; workers are restricted to their own records. |
| DELETE | `/leaves/{leave_id}` | Manager, HR | Delete a leave record. |

### Payroll: `/payroll`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/payroll/` | Manager, HR | Create payroll. |
| GET | `/payroll/` | Manager, HR | List payroll records. |
| GET | `/payroll/{payroll_id}` | Manager, HR | Read payroll. |
| PUT | `/payroll/{payroll_id}` | Manager, HR | Update payroll. |
| DELETE | `/payroll/{payroll_id}` | Manager | Delete payroll. |

### Inventory: `/inventory`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/inventory/items` | Manager, Store keeper | Create an inventory item. |
| GET | `/inventory/items` | Staff | List/filter inventory. |
| GET | `/inventory/items/{item_id}` | Staff | Read an item. |
| PUT | `/inventory/items/{item_id}` | Manager, Store keeper | Update an item. |
| DELETE | `/inventory/items/{item_id}` | Manager, Store keeper | Soft-delete an item. |
| POST | `/inventory/items/{item_id}/transactions` | Manager, Store keeper | Add stock transaction. |
| GET | `/inventory/items/{item_id}/transactions` | Staff | Read item transaction history. |
| GET | `/inventory/dashboard` | Staff | Inventory counts, valuation, low stock, and transaction summary. |

### Suppliers: `/suppliers`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/suppliers/` | Manager, Store keeper | Create supplier. |
| GET | `/suppliers/` | Staff | List suppliers with pagination, search, status, and country filters. |
| GET | `/suppliers/search` | Staff | Search suppliers by `q`. |
| GET | `/suppliers/active` | Staff | List active suppliers. |
| GET | `/suppliers/inactive` | Staff | List inactive suppliers. |
| GET | `/suppliers/{supplier_id}` | Staff | Read supplier. |
| PUT | `/suppliers/{supplier_id}` | Manager, Store keeper | Update supplier. |
| DELETE | `/suppliers/{supplier_id}` | Manager | Soft-delete supplier. |
| PUT | `/suppliers/{supplier_id}/rate` | Manager | Update supplier quality/speed/pricing ratings. |

### Purchasing: no router prefix

The purchase router is mounted at the application root.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/purchase-orders` | Manager, Store keeper | Create a purchase order with items. |
| GET | `/purchase-orders` | Staff | List purchase orders with supplier, status, payment, and search filters. |
| GET | `/purchase-orders/dashboard` | Staff | Purchase counts, spend totals, and top suppliers. |
| GET | `/purchase-orders/{po_id}` | Staff | Read a purchase order and related items, receipts, and payments. |
| PUT | `/purchase-orders/{po_id}` | Manager, Store keeper | Update purchase order. |
| DELETE | `/purchase-orders/{po_id}` | Manager | Delete purchase order. |
| POST | `/purchase-order-items` | Manager, Store keeper | Add an item to a purchase order; requires `purchase_order_id`. |
| PUT | `/purchase-order-items/{item_id}` | Manager, Store keeper | Update a purchase-order item. |
| DELETE | `/purchase-order-items/{item_id}` | Manager, Store keeper | Remove a purchase-order item. |
| POST | `/purchase-orders/{id}/receive` | Manager, Store keeper | Record received goods and update inventory. |
| POST | `/purchase-orders/{id}/approve` | Manager | Approve a purchase order. |
| POST | `/purchase-orders/{id}/reject` | Manager | Reject a purchase order. |
| POST | `/purchase-payments` | Manager, Store keeper | Record payment; requires `purchase_order_id`. |
| GET | `/purchase-payments` | Staff | List purchase payments, optionally filtered by purchase order. |

### Production: `/production`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/production/products` | Manager, Store keeper | Create product. |
| GET | `/production/products` | Staff | List products. |
| GET | `/production/customer-orders` | Staff | List customer orders for production mapping. |
| POST | `/production/` | Manager, Supervisor | Create production order. |
| GET | `/production/` | Staff | List production orders, optionally filtered by status. |
| GET | `/production/dashboard` | Staff | Production KPI dashboard. |
| GET | `/production/reports` | Staff | Production reports. |
| GET | `/production/{id}` | Staff | Read one production order. |
| PUT | `/production/{id}` | Manager, Supervisor | Update production order. |
| DELETE | `/production/{id}` | Manager | Delete production order. |
| POST | `/production/entries` | Manager, Supervisor | Record daily production; broadcasts `PRODUCTION_ENTRY_CREATED`. |
| GET | `/production/{id}/entries` | Staff | List entries for a production order. |

### Production lines: `/production-lines`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/production-lines/` | Manager, Supervisor | Create line. |
| GET | `/production-lines/` | Staff | List lines with worker/machine counts and live efficiency. |
| PUT | `/production-lines/{id}` | Manager, Supervisor | Update line. |
| DELETE | `/production-lines/{id}` | Manager | Delete line. |
| POST | `/production-lines/{id}/assign-worker` | Manager, Supervisor | Assign a worker using `worker_id`. |
| DELETE | `/production-lines/{id}/remove-worker/{worker_id}` | Manager, Supervisor | Remove worker assignment. |
| POST | `/production-lines/{id}/assign-machine` | Manager, Supervisor | Assign machine using `machine_id`. |
| DELETE | `/production-lines/{id}/remove-machine/{machine_id}` | Manager, Supervisor | Remove machine assignment. |

### Defects: `/defects`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/defects/` | Manager, Supervisor | Create defect record. |
| GET | `/defects/` | Staff | List defects. |
| GET | `/defects/reports` | Staff | Defect analytics and rankings. |
| GET | `/defects/{id}` | Staff | Read defect. |
| PUT | `/defects/{id}` | Manager, Supervisor | Update defect. |
| DELETE | `/defects/{id}` | Manager | Delete defect. |

### Machines: `/machines`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/machines/` | Manager, Supervisor | Create machine. |
| GET | `/machines/` | Staff | List machines. |
| GET | `/machines/dashboard` | Staff | Machine utilization and maintenance dashboard. |
| GET | `/machines/{id}` | Staff | Read machine. |
| PUT | `/machines/{id}` | Manager, Supervisor | Update machine. |
| DELETE | `/machines/{id}` | Manager | Delete machine. |
| POST | `/machines/{id}/maintenance` | Manager, Supervisor | Add maintenance record. |
| GET | `/machines/{id}/maintenance` | Staff | List machine maintenance. |
| POST | `/machines/{id}/breakdown` | Manager, Supervisor | Add breakdown record. |
| GET | `/machines/{id}/breakdown` | Staff | List breakdown records. |

### Dashboards: `/dashboard`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/dashboard/manager` | Staff | Manager KPIs, production trend, department attendance, defects, orders, and incidents. |
| GET | `/dashboard/hr` | Staff | Workforce, attendance, leave, and department distribution. |
| GET | `/dashboard/storekeeper` | Staff | Inventory totals, valuation, pending purchases, and low-stock items. |
| GET | `/dashboard/supervisor` | Staff | Active lines, today's production, efficiency, and down machines. |
| GET | `/dashboard/notifications` | Staff | Low-stock, machine, and critical-defect notifications. |

### Reports: `/reports`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/reports/production/download` | Authenticated | Download production CSV. |
| GET | `/reports/attendance/download` | Authenticated | Download attendance CSV. |
| GET | `/reports/inventory/download` | Authenticated | Download inventory CSV. |

### Productivity ML: `/ml`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/ml/productivity/predict` | Currently route-level public | Run manual productivity prediction from supplied features. |
| GET | `/ml/productivity/line-telemetry/{line_id}` | Currently route-level public | Build a feature vector from current ERP line data. |
| POST | `/ml/productivity/predict-realtime/{line_id}` | Currently route-level public | Read ERP telemetry, run prediction, and store an audit record. |
| POST | `/ml/chat` | Currently route-level public | Productivity assistant chat using the agent. |

The productivity response includes predicted productivity, confidence, status, risk level, SHAP factors, and recommendations. Realtime prediction requires actual configured line, department, worker attendance, active product/order, SMV, and target data; it does not invent missing ERP values.

### Prediction history: `/predictions`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/predictions/` | Currently route-level public | Save a prediction history record. |
| GET | `/predictions/` | Currently route-level public | List history with optional team, department, and date filters. |
| GET | `/predictions/dashboard` | Currently route-level public | Aggregate prediction counts, averages, MAE, and high-risk count. |
| GET | `/predictions/trend` | Currently route-level public | Return daily prediction trend. |
| GET | `/predictions/team-comparison` | Currently route-level public | Compare predictions by team. |
| GET | `/predictions/accuracy` | Currently route-level public | Return MAE, RMSE, sample size, and validation status. |
| GET | `/predictions/{id}` | Currently route-level public | Read one prediction record. |
| DELETE | `/predictions/{id}` | Currently route-level public | Delete prediction record. |
| PUT | `/predictions/{id}/actual` | Currently route-level public | Store an observed actual productivity value. |

### Analytics: `/analytics`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/analytics/trends` | Route-dependent | Production/efficiency trend for a date range and optional line. |
| GET | `/analytics/comparison` | Route-dependent | Compare output by line or department. |
| GET | `/analytics/correlation` | Route-dependent | Return overtime/defect correlation data. |
| GET | `/analytics/attendance-heatmap` | Route-dependent | Return department attendance heatmap data. |
| GET | `/analytics/export/excel` | Route-dependent | Export analytics data. |

### AI agent: `/agent`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/agent/chat` | Currently route-level public | Complete agent response with tools called and structured tool details. |
| POST | `/agent/chat/stream` | Currently route-level public | SSE stream with `tool_start`, `tool_result`, `token`, and `done` events. |
| GET | `/agent/tools` | Currently route-level public | List tool names, descriptions, and JSON schemas. |
| POST | `/agent/tools/{tool_name}` | Currently route-level public | Directly execute a registered tool for integrations/testing. |

### WebSocket: `/ws`

The WebSocket router exposes the live factory event feed. The frontend uses it for production and attendance updates. Events currently broadcast by the backend include:

- `PRODUCTION_ENTRY_CREATED`
- `ATTENDANCE_LOGGED`
- `BULK_ATTENDANCE_LOGGED`

## 6. AI Agent Capabilities

The agent has these operational tools:

| Tool | Function |
|---|---|
| `get_today_production` | Today's targets, completed units, remaining units, and efficiency by line. |
| `predict_productivity` | ML prediction and SHAP factors. |
| `get_prediction_history` | Recent predictions and deterministic accuracy summary. |
| `get_kpi_dashboard` | Factory status, attendance, efficiency, defects, orders, low stock, and machines. |
| `get_line_efficiency` | Current-week line ranking and efficiency gaps. |
| `get_low_stock_items` | Materials below minimum stock with suppliers and urgency. |
| `get_today_attendance` | Attendance by department. |
| `estimate_order_completion` | Estimated completion date and deadline risk. |
| `predict_defect_risk` | Defect probability and factors for a line. |
| `search_hr_policy` | Search HR policies and SOPs in ChromaDB. |
| `get_worker_risk_list` | Predicted absenteeism risk. |
| `get_payroll_summary` | Monthly payroll totals and statutory contributions. |
| `predict_line_productivity` | Detailed line productivity inference. |
| `get_machine_status` | Machine status, breakdowns, and maintenance. |
| `get_order_status` | Buyer order progress and deadlines. |

The agent uses Claude when configured with a valid `ANTHROPIC_API_KEY`. Without it, the deterministic intent dispatcher still executes the operational tools and produces a manager-readable response.

## 7. Database Model Areas

The main tables/models are:

- `users`: login identity, role, active status, optional worker link.
- `workers`: employee profiles, departments, designations, salary, and status.
- `attendance`: daily status, check-in/out, overtime, and notes.
- `departments`, `designations`: organizational structure.
- `leaves`: applications, approvals, dates, reasons, and approvers.
- `payroll`: salary, overtime, EPF/ETF, deductions, and payment data.
- `inventory_items`: material catalog, stock, minimums, unit, warehouse, and supplier.
- `inventory_transactions`: stock movement audit trail.
- `suppliers`: supplier contact, ratings, status, and payment information.
- `purchase_orders`, `purchase_order_items`, `purchase_receipts`, `purchase_payments`: procurement lifecycle.
- `products`, `orders`, `production_orders`, `production_entries`: production planning and execution.
- `production_lines`, `line_workers`, `line_machines`: shop-floor organization and assignments.
- `defects`: quality events, severity, root cause, worker, machine, and line references.
- `machines`, `machine_maintenance`, `machine_breakdowns`: asset lifecycle and downtime.
- `prediction_history`: saved ML predictions and manually entered actual productivity.

## 8. ML and Data Behavior

### Manual prediction

The client submits production date, quarter, department, day, team, target productivity, SMV, WIP, overtime, incentive, idle time, idle workers, style changes, and worker count. The backend normalizes values to the training schema, runs the joblib pipeline, and generates SHAP explanations.

### Realtime prediction

The realtime aggregator reads line assignments, today's attendance, active order/product, production entries, machine breakdowns, payroll incentives, and style changes. Missing required operational values produce an error instead of a fabricated prediction.

### Prediction history

Manual predictions are saved only when the user selects **Save Prediction Output**. Realtime predictions are recorded automatically after a successful realtime sync. Actual productivity is entered later through `/predictions/{id}/actual`.

## 9. Local Setup

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The repository's `Procfile` uses `uvicorn main:app`; local development should use `app.main:app` from the repository root or configure the module path appropriately.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Production build:

```powershell
npm run build
```

### Important environment variables

- `DATABASE_URL`: SQLAlchemy database connection string.
- `SECRET_KEY`: JWT signing key. Set a strong production value; do not use the fallback development key.
- `ALGORITHM`: JWT algorithm, normally `HS256`.
- `ACCESS_TOKEN_EXPIRE_MINUTES`: JWT lifetime.
- `ANTHROPIC_API_KEY`: Optional Claude API key for LLM tool calling.
- `CLAUDE_MODEL`: Optional Claude model name.

## 10. Testing and Quality Checks

Backend tests are under `backend/app/tests` and include agent, predictor, seeder, and service checks. Useful commands:

```powershell
cd backend
python -m app.tests.test_agent
python -m app.tests.test_predictor
python -m py_compile app/main.py
```

Frontend checks:

```powershell
cd frontend
npm run build
npm run lint
```

## 11. Operational Data Rules

- Dashboard values should come from database queries; empty database results should be displayed as empty states, not invented totals.
- Predictions are estimates and must be validated against recorded actual productivity.
- Purchase, payroll, leave, and disciplinary decisions still require the corresponding human approval workflow.
- API keys, passwords, JWT secrets, and database credentials must never be sent to the AI agent.

## 12. Current Implementation Notes

- The frontend currently uses a fixed API origin of `http://127.0.0.1:8000`; production deployments should move this to an environment variable.
- Some ML endpoints are not protected by `get_current_user` at the router level and should be secured before production deployment.
- Startup creates SQLAlchemy tables and seeds demo users if missing. Operational seed data should be managed deliberately in production.
- The frontend contains quick demo login buttons that use the seeded demo accounts; remove or disable them for production.
- Demand, standalone defect, and attendance prediction screens are navigation placeholders pending validated models.
- The backend and frontend contain some legacy compatibility fields and naming inconsistencies, such as `sweing` in the training dataset versus `Sewing` in the UI.

## 13. Related Documentation

- [AI Agent Guide](AGENT_GUIDE.md)
- [Backend dependency manifest](../backend/requirements.txt)
- [Frontend package manifest](../frontend/package.json)
- [Backend application entry point](../backend/app/main.py)
