# GarmentOS AI Agent Guide

For the complete application architecture, frontend features, database areas, setup instructions, and all API endpoints, see [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md).

GarmentOS AI is the factory operations assistant. Ask it a direct question in normal language. It reads the latest data available through the relevant GarmentOS tool, explains the result, and suggests an operational next step.

## What the Agent Can Do

### Factory overview

- Factory KPI summary: attendance, line efficiency, defect rate, active orders, low-stock alerts, and machines needing service.
- Today's production: target, completed units, remaining units, and efficiency for all lines or one line.
- Line efficiency: compare lines for the current week, including the best performer, worst performer, gap to target, and likely cause.

Example questions:

- `How is the factory performing today?`
- `How many units did Line 3 complete today?`
- `Which production line is performing worst this week?`

### Inventory and purchasing

- Low-stock materials by category: fabric, thread, trim, button, or all materials.
- Current stock, safety minimum, shortage quantity, urgency, and supplier.

Example questions:

- `Which fabrics are below the safety minimum?`
- `Show all low-stock materials.`
- `Which thread needs urgent reordering?`

The agent reports a shortage in plain language. For example, “2 meters available, minimum 100 meters, 98 meters short” means the store has 98 meters less than the safety minimum. Confirm the required order quantity with procurement before placing a purchase order.

### People and attendance

- Today's attendance by sewing, cutting, finishing, or all departments.
- Present, late, absent, on leave, headcount, and attendance rate.
- Workers with elevated predicted absenteeism risk for tomorrow.

Example questions:

- `Who is absent today in sewing?`
- `What is the attendance rate in cutting today?`
- `Which workers may be absent tomorrow?`

### Orders and production planning

- Active customer order status for buyers such as ZARA, H&M, or Nike.
- Produced quantity, remaining quantity, completion rate, assigned line, and deadline.
- Estimated completion date using order quantity, product type, number of lines, efficiency, and target date.

Example questions:

- `Show the current status of ZARA orders.`
- `When will a 20,000-piece polo order finish on two lines?`
- `Is the order due on September 20 at risk?`

### Quality and machinery

- Defect probability and risk factors for a production line.
- Machine operating status, breakdowns, downtime, maintenance, and recent breakdown logs.

Example questions:

- `What is the defect risk for Line 2?`
- `Which machines are down or under maintenance?`
- `What caused the latest machine downtime?`

### Productivity and predictions

- Productivity predictions for a line using SMV, WIP, overtime, incentives, idle time, style changes, and worker count.
- Recent prediction history and average prediction error.
- Explanation of the main model factors affecting a prediction.

Example questions:

- `Predict productivity for Line 1 with 60 workers.`
- `What happens if overtime is reduced?`
- `How accurate were recent productivity predictions?`

Predictions are decision support, not a guarantee. Include the line number and input values when a more specific result is needed.

### HR policies and factory SOPs

- Search the GarmentOS knowledge base for leave, overtime, attendance, payroll benefits, grievance, safety, machinery, and quality procedures.

Example questions:

- `What is the maternity leave approval process?`
- `What should an operator do when a needle breaks?`
- `What is the procedure for a critical quality defect?`

Policy answers are based on the documents currently stored in the GarmentOS knowledge base. For legal or disciplinary decisions, confirm the answer with HR or the responsible manager.

### Payroll

- Monthly gross payroll, EPF employee contribution, EPF employer contribution, ETF, statutory remittance, and net payout.

Example questions:

- `What is the total payroll for June 2024?`
- `Show the EPF and ETF totals for this month.`

## How to Ask Better Questions

Include the scope, time period, and decision you need:

- Scope: line number, department, buyer, material category, or machine.
- Time: today, this week, a month, or a target date.
- Decision: explain, compare, identify risk, or recommend an action.

Good example: `Compare sewing lines this week and tell me which one needs immediate attention and why.`

The agent may use fallback defaults when a question omits required planning values. For a reliable estimate, provide the order quantity, product type, assigned lines, expected efficiency, and deadline.

## What the Agent Does Not Do

- It does not replace approval workflows for purchase orders, payroll, leave, or disciplinary actions.
- It does not guarantee a prediction or completion date.
- It cannot answer accurately about data that has not been recorded in GarmentOS.
- It should not be given passwords, API keys, or other secrets.

## Available Operational Tools

| Tool | Purpose |
| --- | --- |
| `get_kpi_dashboard` | Factory-wide KPI snapshot |
| `get_today_production` | Today's output by line |
| `get_line_efficiency` | Line ranking and efficiency gaps |
| `get_low_stock_items` | Materials below safety minimum |
| `get_today_attendance` | Department attendance |
| `get_worker_risk_list` | Predicted absenteeism risk |
| `get_order_status` | Customer order progress |
| `estimate_order_completion` | Completion date and deadline risk |
| `predict_productivity` | Productivity prediction with factors |
| `predict_line_productivity` | Detailed line productivity model |
| `get_prediction_history` | Recent prediction records and accuracy |
| `predict_defect_risk` | Line quality risk prediction |
| `get_machine_status` | Machine health and downtime |
| `search_hr_policy` | HR policy and SOP search |
| `get_payroll_summary` | Monthly payroll totals |

## API Endpoints

- `POST /agent/chat`: complete response for application integrations.
- `POST /agent/chat/stream`: streamed response for the web chat drawer.
- `GET /agent/tools`: list of tools and their input schemas.
- `POST /agent/tools/{tool_name}`: direct tool invocation for controlled testing and integrations.