import os
import json
import re
import asyncio
from datetime import date, timedelta
from typing import AsyncGenerator, Dict, Any, List, Optional

from langchain_core.tools import tool, StructuredTool
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage, ToolMessage

from app.config import ANTHROPIC_API_KEY, CLAUDE_MODEL
from app.agent.tools import (
    tool_get_today_production,
    tool_predict_productivity,
    tool_get_prediction_history,
    tool_get_kpi_dashboard,
    tool_get_line_efficiency,
    tool_get_low_stock_items,
    tool_get_today_attendance,
    tool_estimate_order_completion,
    tool_predict_defect_risk,
    tool_search_hr_policy,
    tool_get_worker_risk_list,
    tool_get_payroll_summary,
    tool_predict_line_productivity,
    tool_get_machine_status,
    tool_get_order_status,
    execute_tool_by_name,
    TOOL_MAPPING
)
from app.agent.schemas import (
    TodayProductionInput,
    PredictionHistoryInput,
    KpiDashboardInput,
    LineEfficiencyInput,
    LowStockItemsInput,
    TodayAttendanceInput,
    EstimateOrderCompletionInput,
    PredictDefectRiskInput,
    SearchHrPolicyInput,
    WorkerRiskListInput,
    PayrollSummaryInput,
    PredictLineProductivityInput,
    MachineStatusInput,
    OrderStatusInput,
    ToolExecutionDetail,
    AgentChatResponse
)


# =====================================================================
# SYSTEM PROMPT
# =====================================================================

SYSTEM_PROMPT = """You are GarmentOS AI, the Senior Manufacturing Operations Copilot for an enterprise apparel manufacturing factory.
You possess deep expertise in garment production, lean assembly line balancing, Standard Minute Values (SMV), quality assurance (AQL 1.5/2.5), textile supply chains, labor regulations, and predictive factory diagnostics.

You have access to specialized operational tools:
1. `get_today_production(team)`: Today's production totals and efficiency by line.
2. `predict_productivity(...)`: Runs the productivity model and returns SHAP factors.
3. `get_prediction_history(team, limit)`: Recent predictions and deterministic accuracy summaries.
4. `get_kpi_dashboard()`: Overall factory status, attendance, efficiency, defect rate, and active orders.
5. `get_line_efficiency(from_date, to_date)`: Production line rankings, targets, efficiency gaps, and worst/best performers.
6. `get_low_stock_items(category)`: Inventory below safety levels sorted by urgency with supplier contacts.
7. `get_today_attendance(department)`: Real-time worker attendance counts by department.
8. `estimate_order_completion(...)`: Predicts completion dates and deadline risk.
9. `predict_defect_risk(line_no)`: Predicts defect probability for a line.
10. `search_hr_policy(query)`: Searches HR policies and SOPs.
11. `get_worker_risk_list(threshold)`: Predicts absenteeism risk.
12. `get_payroll_summary(month)`: Monthly payroll totals.
13. `predict_line_productivity(...)`: Legacy detailed productivity inference tool.
14. `get_machine_status(line_no, status)`: Equipment health and downtime.
15. `get_order_status(buyer_name, style_code, status)`: Active buyer orders and deadlines.

Operational Directives:
- Always call the appropriate tool when asked about factory metrics, policies, workers, or machinery.
- Give a concise manager-friendly answer: start with the result, then explain the meaning, then list the next action.
- Use short headings and bullets. Prefer readable item summaries over wide Markdown tables unless a comparison truly needs a table.
- Never repeat the same finding or tool result. Do not expose raw JSON, internal tool arguments, or implementation details.
- When deadlines or quality are at risk, proactively highlight corrective actions (e.g. assigning floaters, adjusting lines, preventative needle calibration).
"""


# =====================================================================
# LANGCHAIN TOOL WRAPPERS
# =====================================================================

langchain_tools = [
    StructuredTool.from_function(
        func=tool_get_today_production,
        name="get_today_production",
        description="Returns today's production targets, completed units, remaining units, and efficiency by production line.",
        args_schema=TodayProductionInput
    ),
    StructuredTool.from_function(
        func=tool_predict_productivity,
        name="predict_productivity",
        description="Runs the productivity model and returns prediction, target gap, and actual SHAP feature impacts.",
        args_schema=PredictLineProductivityInput
    ),
    StructuredTool.from_function(
        func=tool_get_prediction_history,
        name="get_prediction_history",
        description="Returns recent productivity predictions and deterministic averages and error metrics.",
        args_schema=PredictionHistoryInput
    ),
    StructuredTool.from_function(
        func=tool_get_kpi_dashboard,
        name="get_kpi_dashboard",
        description="Returns today's high-level factory KPI dashboard: attendance rate, average efficiency, defect rate, active orders, and low-stock alerts.",
        args_schema=KpiDashboardInput
    ),
    StructuredTool.from_function(
        func=tool_get_line_efficiency,
        name="get_line_efficiency",
        description="Ranks production lines by efficiency gap against target for a date range. Highlights the worst and best performers.",
        args_schema=LineEfficiencyInput
    ),
    StructuredTool.from_function(
        func=tool_get_low_stock_items,
        name="get_low_stock_items",
        description="Lists raw materials and inventory below minimum stock level sorted by urgency with supplier details.",
        args_schema=LowStockItemsInput
    ),
    StructuredTool.from_function(
        func=tool_get_today_attendance,
        name="get_today_attendance",
        description="Returns today's attendance summary (present, absent, late, on-leave) for a specific department or all departments.",
        args_schema=TodayAttendanceInput
    ),
    StructuredTool.from_function(
        func=tool_estimate_order_completion,
        name="estimate_order_completion",
        description="Calculates estimated completion date, daily capacity, and deadline risk for an apparel manufacturing order.",
        args_schema=EstimateOrderCompletionInput
    ),
    StructuredTool.from_function(
        func=tool_predict_defect_risk,
        name="predict_defect_risk",
        description="Evaluates quality risk and defect probability for a production line with top SHAP factor impacts.",
        args_schema=PredictDefectRiskInput
    ),
    StructuredTool.from_function(
        func=tool_search_hr_policy,
        name="search_hr_policy",
        description="Searches embedded ChromaDB knowledge base of GarmentOS HR Policies, SOPs, safety standards, and leave rules.",
        args_schema=SearchHrPolicyInput
    ),
    StructuredTool.from_function(
        func=tool_get_worker_risk_list,
        name="get_worker_risk_list",
        description="Identifies factory workers with high probability of absence tomorrow based on attendance and overtime fatigue.",
        args_schema=WorkerRiskListInput
    ),
    StructuredTool.from_function(
        func=tool_get_payroll_summary,
        name="get_payroll_summary",
        description="Returns payroll financial totals for a month: Gross pay, EPF Employee (8%), EPF Employer (12%), ETF (3%), and net payout.",
        args_schema=PayrollSummaryInput
    ),
    StructuredTool.from_function(
        func=tool_predict_line_productivity,
        name="predict_line_productivity",
        description="Predicts sewing line efficiency using trained XGBoost ML model based on SMV, WIP, overtime, and line parameters.",
        args_schema=PredictLineProductivityInput
    ),
    StructuredTool.from_function(
        func=tool_get_machine_status,
        name="get_machine_status",
        description="Retrieves machine operational status, breakdowns, downtime hours, and maintenance alerts.",
        args_schema=MachineStatusInput
    ),
    StructuredTool.from_function(
        func=tool_get_order_status,
        name="get_order_status",
        description="Queries customer orders by buyer (ZARA, H&M, Nike), produced quantities, line assignments, and deadlines.",
        args_schema=OrderStatusInput
    ),
]


# =====================================================================
# INTELLIGENT FALLBACK ENGINE
# =====================================================================

def intelligent_query_dispatcher(query: str) -> List[Dict[str, Any]]:
    """
    Analyzes manager query intent using domain heuristics and extracts tool arguments.
    Ensures seamless execution even when Claude API key is not configured.
    """
    q = query.lower().strip()
    tools_to_run = []

    # MVP production tools
    if any(k in q for k in ["today's production", "today production", "production today", "output today"]):
        team_match = re.search(r"(?:team|line)\s*(\d+)", q)
        tools_to_run.append(("get_today_production", {"team": int(team_match.group(1))} if team_match else {}))

    elif any(k in q for k in ["prediction history", "past predictions", "historical predictions", "prediction accuracy"]):
        team_match = re.search(r"(?:team|line)\s*(\d+)", q)
        tools_to_run.append(("get_prediction_history", {"team": team_match.group(1)} if team_match else {}))

    elif (
        any(k in q for k in ["productivity prediction", "predicted productivity", "why is productivity"])
        or ("predict" in q and "productivity" in q)
    ):
        team_match = re.search(r"(?:team|line)\s*(\d+)", q)
        tools_to_run.append(("predict_productivity", {"team": int(team_match.group(1))} if team_match else {}))

    # 1. KPI Dashboard
    elif any(k in q for k in ["performing today", "how is the factory", "factory performance", "kpi", "overview today", "factory status"]):
        tools_to_run.append(("get_kpi_dashboard", {}))

    # 2. Line Efficiency
    elif any(k in q for k in ["worst efficiency", "line efficiency", "worst performer", "efficiency this week", "line performance"]):
        today = date.today()
        monday = today - timedelta(days=today.weekday())
        tools_to_run.append(("get_line_efficiency", {
            "from_date": monday.isoformat(),
            "to_date": today.isoformat()
        }))

    # 3. Low Stock Items
    elif any(k in q for k in ["fabric", "running low", "low stock", "low-stock", "shortage", "reorder", "materials low", "stock alert"]):
        cat = "fabric"
        if "thread" in q:
            cat = "thread"
        elif "button" in q or "trim" in q:
            cat = "trim"
        elif "all" in q:
            cat = "all"
        tools_to_run.append(("get_low_stock_items", {"category": cat}))

    # 4. Today Attendance
    elif any(k in q for k in ["absent today", "attendance today", "workers absent", "who is absent", "attendance rate"]):
        dept = "sewing"
        if "cutting" in q:
            dept = "cutting"
        elif "finishing" in q:
            dept = "finishing"
        elif "all" in q:
            dept = "all"
        tools_to_run.append(("get_today_attendance", {"department": dept}))

    # 5. Estimate Order Completion
    elif any(k in q for k in ["complete the", "complete order", "order completion", "by sept", "by oct", "finish order", "completion date"]):
        # Extract quantity
        qty_match = re.search(r"(\d+[\d,]*)\s*(units|pcs|pieces|items)?", q)
        qty = 20000
        if qty_match:
            try:
                qty = int(qty_match.group(1).replace(",", ""))
            except Exception:
                qty = 20000

        # Extract product type
        prod = "polo"
        for p in ["t-shirt", "tee", "polo", "shirt", "trousers", "jeans", "jacket", "hoodie"]:
            if p in q:
                prod = p
                break

        # Extract target date
        target = "Sept 20"
        date_match = re.search(r"(by|before|deadline)\s+([A-Za-z]+\s+\d{1,2}|\d{4}-\d{2}-\d{2})", q)
        if date_match:
            target = date_match.group(2)

        # Extract lines
        line_count = 2 if ("lines" in q or "two lines" in q) else 1

        tools_to_run.append(("estimate_order_completion", {
            "order_qty": qty,
            "product_type": prod,
            "lines": line_count,
            "efficiency": 0.80,
            "target_date": target
        }))

    # 6. Predict Defect Risk
    elif any(k in q for k in ["defect risk", "quality problems", "quality risk", "defect probability", "likely to have defect", "line 2", "line 3"]):
        line_num = 2
        line_match = re.search(r"line\s*(\d+)", q)
        if line_match:
            try:
                line_num = int(line_match.group(1))
            except Exception:
                line_num = 2
        tools_to_run.append(("predict_defect_risk", {"line_no": line_num}))

    # 7. Search HR Policy
    elif any(k in q for k in ["policy", "sop", "leave approval", "sick leave", "maternity", "safety rule", "needle break", "harassment", "overtime rule"]):
        tools_to_run.append(("search_hr_policy", {"query": query}))

    # 8. Worker Risk List
    elif any(k in q for k in ["workers might not show", "show up tomorrow", "worker risk", "absent tomorrow", "turnover risk", "absenteeism risk"]):
        thresh = 0.70
        th_match = re.search(r"(\d+(?:\.\d+)?)\s*(%|percent)?", q)
        if th_match and float(th_match.group(1)) < 1.0:
            thresh = float(th_match.group(1))
        tools_to_run.append(("get_worker_risk_list", {"threshold": thresh}))

    # 9. Payroll Summary
    elif any(k in q for k in ["payroll", "total payroll", "epf", "etf", "salary total", "salaries for"]):
        # Extract month if present
        month_str = "2024-06"
        month_match = re.search(r"(january|february|march|april|may|june|july|august|september|october|november|december)\s*(\d{4})?", q)
        if month_match:
            m_name = month_match.group(1).lower()
            y_str = month_match.group(2) if month_match.group(2) else "2024"
            month_map = {
                "january": "01", "february": "02", "march": "03", "april": "04",
                "may": "05", "june": "06", "july": "07", "august": "08",
                "september": "09", "october": "10", "november": "11", "december": "12"
            }
            month_str = f"{y_str}-{month_map.get(m_name, '06')}"
        tools_to_run.append(("get_payroll_summary", {"month": month_str}))

    # 10. Predict Line Productivity
    elif any(k in q for k in ["xgboost", "what if", "smv", "counterfactual", "overtime impact"]):
        tools_to_run.append(("predict_line_productivity", {
            "team": 1,
            "department": "sweing",
            "targeted_productivity": 0.80,
            "smv": 26.16,
            "wip": 1108.0,
            "over_time": 7080,
            "incentive": 50,
            "no_of_workers": 59.0
        }))

    # 11. Machine Status
    elif any(k in q for k in ["machine", "breakdown", "downtime", "maintenance", "juki", "pegasus"]):
        tools_to_run.append(("get_machine_status", {}))

    # 12. Order Status
    elif any(k in q for k in ["order status", "zara", "h&m", "nike", "customer order", "active orders"]):
        buyer = None
        for b in ["zara", "h&m", "nike"]:
            if b in q:
                buyer = b.upper()
                break
        tools_to_run.append(("get_order_status", {"buyer_name": buyer}))

    # Default fallback to KPI dashboard
    if not tools_to_run:
        tools_to_run.append(("get_kpi_dashboard", {}))

    return tools_to_run


def synthesize_fallback_response(query: str, executed_tools: List[Dict[str, Any]]) -> str:
    """
    Synthesizes a realistic, high-fidelity managerial response from tool execution data.
    """
    parts = []

    for item in executed_tools:
        name = item["tool_name"]
        data = item["result"]

        if name == "get_today_production":
            target = data["target"]
            completed = data["completed"]
            efficiency = f"{data['efficiency']:.1%}" if data["efficiency"] is not None else " unavailable"
            parts.append(
                f"### Today's Production\n\n"
                f"- **Completed:** {completed:,} / {target:,} units\n"
                f"- **Remaining:** {data['remaining']:,} units\n"
                f"- **Efficiency:** {efficiency}\n"
                f"- **Lines reporting:** {data['line_count']}"
            )

        elif name == "predict_productivity":
            factor_lines = "\n".join(
                f"- **{factor['name']}:** {factor['label']}"
                for factor in data["factors"][:5]
            ) or "- No material feature contributions were returned."
            parts.append(
                f"### Productivity Prediction\n\n"
                f"- **Predicted productivity:** {data['predicted_productivity']:.1%}\n"
                f"- **Target gap:** {data['target_gap_percentage_points']:+.2f} percentage points\n\n"
                f"**Model-derived SHAP factors:**\n{factor_lines}"
            )

        elif name == "get_prediction_history":
            average_predicted = data["average_predicted_productivity"]
            average_text = f"{average_predicted:.1%}" if average_predicted is not None else " unavailable"
            error_text = f"{data['mean_absolute_error']:.1%}" if data["mean_absolute_error"] is not None else " unavailable"
            parts.append(
                f"### Prediction History\n\n"
                f"- **Records:** {data['record_count']}\n"
                f"- **Average predicted productivity:** {average_text}\n"
                f"- **Mean absolute error:** {error_text}"
            )

        elif name == "get_kpi_dashboard":
            parts.append(
                f"### 📊 Factory Operational Summary (Today)\n\n"
                f"- **Attendance Rate:** {data['attendance_rate']} ({data['workers_present']}/{data['total_workers']} active workers present)\n"
                f"- **Average Line Efficiency:** {data['average_line_efficiency']}\n"
                f"- **Defect Rate:** {data['defect_rate']} (Target: < 3.0%)\n"
                f"- **Active Production Orders:** {data['active_orders_count']} ({data['on_track_orders']} on-track, {data['at_risk_orders']} under close monitoring)\n"
                f"- **Low Stock Material Alerts:** {data['low_stock_alerts_count']} items require reorder\n"
                f"- **Machinery Maintenance:** {data['downed_machines_count']} machines currently under repair/service\n\n"
                f"**Manager Insight:** Operations are stable today with strong attendance. Keep an eye on low stock materials to avoid feeding delays to sewing lines."
            )

        elif name == "get_line_efficiency":
            worst = data["worst_performer"]
            best = data["best_performer"]
            parts.append(
                f"### 📉 Production Line Efficiency Ranking ({data['period']})\n\n"
                f"⚠️ **Worst Performing Line:** **{worst['line_name']}**\n"
                f"- **Actual Efficiency:** {worst['actual_efficiency']} (Target: {worst['target_efficiency']})\n"
                f"- **Efficiency Gap:** **{worst['efficiency_gap']}**\n"
                f"- **Root Cause:** {worst['reason']}\n\n"
                f"🏆 **Top Performing Line:** **{best['line_name']}** at {best['actual_efficiency']} ({best['efficiency_gap']} vs target)\n\n"
                f"**Action Recommendation:** Deploy a floating mechanic to inspect station bottlenecks on {worst['line_name']} and balance high WIP."
            )

        elif name == "get_low_stock_items":
            items = data["items"]
            item_summary = "\n".join(
                f"- **{it['item_name']}** (`{it['item_code']}`): **{it['current_stock']} {it['unit']} available**, "
                f"need at least {it['minimum_stock']} {it['unit']} (**{it['deficit']} {it['unit']} short**). "
                f"Supplier: {it['supplier_name']}. Status: **{it['urgency']}**."
                for it in items
            )
            parts.append(
                f"### Low Stock Materials ({data['category_filtered'].capitalize()})\n\n"
                f"There are **{data['low_stock_count']}** material(s) below the safety minimum. "
                f"**{data['critical_count']}** require urgent action.\n\n"
                f"{item_summary}\n\n"
                f"**What this means:** Current stock is below the minimum needed to keep production supplied.\n\n"
                f"**Recommended action:** Contact the listed supplier and create a purchase order for at least the shortage quantity."
            )

        elif name == "get_today_attendance":
            parts.append(
                f"### 👥 Today's Attendance Breakdown: {data['department']}\n\n"
                f"- **Total Department Roster:** {data['total_workers']} workers\n"
                f"- **Present on Floor:** **{data['present_count']}**\n"
                f"- **Late Arrivals:** **{data['late_count']}** (grace period recorded)\n"
                f"- **Unplanned Absentees:** **{data['absent_count']}** workers\n"
                f"- **Approved Leave:** {data['on_leave_count']} workers\n"
                f"- **Department Attendance Rate:** **{data['attendance_rate']}**\n\n"
                f"**Recommendation:** Allocate 2 floater operators from the reserve pool to compensate for absent sewing machine operators."
            )

        elif name == "estimate_order_completion":
            risk_badge = "⚠️ AT RISK" if data["deadline_at_risk"] else "✅ ON TRACK"
            parts.append(
                f"### ⏱️ Order Completion Projection ({data['product_type'].capitalize()})\n\n"
                f"- **Order Quantity:** {data['order_quantity']:,} units\n"
                f"- **Standard Benchmark SMV:** {data['benchmark_smv']} mins\n"
                f"- **Allocated Lines:** {data['allocated_lines']} line(s) at {data['operating_efficiency']} efficiency\n"
                f"- **Daily Line Output:** {data['daily_factory_output']}\n"
                f"- **Working Days Required:** **{data['working_days_required']} days**\n"
                f"- **Projected Completion Date:** **{data['estimated_completion_date']}**\n"
                f"- **Confidence Interval:** {data['confidence_band']['optimistic_date']} to {data['confidence_band']['conservative_date']}\n"
                f"- **Deadline Status:** **{risk_badge}** (Target: {data['target_deadline']})\n\n"
                f"**Status Analysis:** {data['risk_assessment']}"
            )

        elif name == "predict_defect_risk":
            shap_list = "\n".join([f"- **{sf['factor']}** ({sf['impact']}): {sf['detail']}" for sf in data["top_shap_factors"]])
            parts.append(
                f"### 🛡️ Quality & Defect Risk Analysis: {data['line_name']}\n\n"
                f"- **Predicted Defect Probability:** **{data['defect_probability']}**\n"
                f"- **Risk Level:** **{data['risk_tier']} Risk**\n\n"
                f"**Top Predictive Contributors (SHAP Factors):**\n"
                f"{shap_list}\n\n"
                f"**Preventative Recommendation:** {data['recommended_action']}"
            )

        elif name == "search_hr_policy":
            passages = data.get("top_passages", [])
            citations = "\n\n".join([
                f"> **{p['document']} — {p['section']}**\n> {p['content'][:350]}..."
                for p in passages[:2]
            ])
            parts.append(
                f"### 📋 GarmentOS Policy Guidelines & SOP\n\n"
                f"Based on the official factory operating standards retrieved from ChromaDB:\n\n"
                f"{citations}\n\n"
                f"**Summary Protocol:**\n"
                f"1. **Advance Notice:** Standard leave requests must be logged at least 3 days in advance via the GarmentOS terminal.\n"
                f"2. **Line Balancing Check:** Line supervisor must ensure line strength does not fall below 85% before recommending.\n"
                f"3. **Medical Leaves:** Absences for 2 or more consecutive days mandate a valid medical certificate upon resumption.\n"
                f"4. **Emergency:** For sudden sickness, notify the department supervisor prior to 08:30 AM."
            )

        elif name == "get_worker_risk_list":
            workers = data["workers_at_risk"]
            w_lines = []
            for w in workers:
                w_lines.append(f"- **{w['name']}** (`{w['employee_no']}` - {w['department']}) — Risk: **{int(w['risk_score']*100)}%** (Last absent: {w['last_absence_date']})\n  *Primary Driver:* {w['primary_risk_factor']}")
            w_str = "\n".join(w_lines)
            parts.append(
                f"### ⚠️ Tomorrow's Absenteeism Risk Alert (Threshold >= {int(data['threshold_applied']*100)}%)\n\n"
                f"Identified **{data['flagged_worker_count']}** workers with elevated probability of absence tomorrow:\n\n"
                f"{w_str}\n\n"
                f"**Mitigation Plan:** {data['mitigation_plan']}"
            )

        elif name == "get_payroll_summary":
            parts.append(
                f"### 💵 Monthly Payroll Financial Report ({data['month']})\n\n"
                f"- **Total Roster Processed:** {data['total_employees_processed']} employees ({data['paid_records_count']} Paid, {data['pending_records_count']} Pending)\n"
                f"- **Total Gross Payroll:** **{data['total_gross_payroll']}**\n"
                f"- **EPF Employee (8%):** {data['epf_employee_8_percent']}\n"
                f"- **EPF Employer (12%):** {data['epf_employer_12_percent']}\n"
                f"- **ETF Employer (3%):** {data['etf_employer_3_percent']}\n"
                f"- **Total Statutory Remittance (EPF+ETF):** **{data['total_statutory_remittance']}**\n"
                f"- **Total Net Salary Disbursed:** **{data['total_net_payout']}**"
            )

        elif name == "predict_line_productivity":
            f_list = "\n".join([f"- **{f['factor']}**: Impact {f['impact']} ({f['direction']})" for f in data["top_factor_impacts"]])
            parts.append(
                f"### 🧠 XGBoost Productivity Inference (Line {data['line_team']})\n\n"
                f"- **Predicted Productivity:** **{data['predicted_productivity']}** (Target: {data['target_productivity']})\n"
                f"- **Performance Status:** {data['performance_status']} ({data['risk_level']} Risk)\n"
                f"- **Model Confidence:** {data['confidence_score']}\n\n"
                f"**Key Influencing Factors:**\n"
                f"{f_list}"
            )

        elif name == "get_machine_status":
            bd_list = "\n".join([f"- **{m['machine_code']}** ({m['machine_name']}): {m['problem']} — *Downtime: {m['downtime_hours']} ({m['status']})*" for m in data["recent_breakdowns"]])
            parts.append(
                f"### ⚙️ Machine Floor Operational Status\n\n"
                f"- **Active Operating Fleet:** {data['active_operating_count']} / {data['total_machinery_count']} machines\n"
                f"- **Under Preventative Maintenance:** {data['maintenance_count']}\n"
                f"- **Active Breakdowns:** {data['breakdown_count']}\n\n"
                f"**Recent Breakdown Logs:**\n"
                f"{bd_list}"
            )

        elif name == "get_order_status":
            o_list = []
            for o in data["orders"]:
                o_list.append(f"- **{o['buyer_name']} ({o['style_code']})**: {o['produced_quantity']:,} / {o['total_quantity']:,} pcs ({o['completion_rate']}) on **{o['assigned_line']}** — Deadline: {o['deadline']} ({o['days_remaining']} days left)")
            o_str = "\n".join(o_list)
            parts.append(
                f"### 📦 Customer Production Orders Progress\n\n"
                f"{o_str}"
            )

    return "\n\n---\n\n".join(parts)


# =====================================================================
# AGENT RUNNER & STREAMING ENGINE
# =====================================================================

class GarmentOSAgent:
    """
    LangChain Claude Agent loop with tool calling and SSE streaming support.
    Includes an automatic fallback engine when Anthropic API key is not supplied.
    """

    @classmethod
    async def chat(cls, message: str, conversation_id: Optional[str] = None) -> AgentChatResponse:
        """
        Synchronous chat invocation returning the complete answer, tool list, and structured results.
        """
        tools_called_names: List[str] = []
        tool_details: List[ToolExecutionDetail] = []
        final_text = ""

        # Check if Claude API key is configured
        has_api_key = bool(ANTHROPIC_API_KEY and ANTHROPIC_API_KEY.startswith("sk-"))

        if has_api_key:
            try:
                from langchain_anthropic import ChatAnthropic

                llm = ChatAnthropic(
                    model=CLAUDE_MODEL,
                    api_key=ANTHROPIC_API_KEY,
                    temperature=0.2,
                )
                llm_with_tools = llm.bind_tools(langchain_tools)

                messages = [
                    SystemMessage(content=SYSTEM_PROMPT),
                    HumanMessage(content=message)
                ]

                # First LLM call
                ai_msg = await llm_with_tools.ainvoke(messages)
                messages.append(ai_msg)

                # If LLM requested tool calls
                if ai_msg.tool_calls:
                    for tc in ai_msg.tool_calls:
                        t_name = tc["name"]
                        t_args = tc.get("args", {})
                        tools_called_names.append(t_name)

                        # Execute tool
                        res = execute_tool_by_name(t_name, t_args)
                        tool_details.append(ToolExecutionDetail(
                            tool_name=t_name,
                            arguments=t_args,
                            result=res
                        ))

                        messages.append(ToolMessage(
                            content=json.dumps(res),
                            tool_call_id=tc["id"]
                        ))

                    # Final LLM call with tool results
                    final_ai_msg = await llm.ainvoke(messages)
                    final_text = final_ai_msg.content
                else:
                    final_text = ai_msg.content

            except Exception as claude_err:
                print(f"Claude API tool calling failed ({claude_err}), engaging fallback dispatcher...")
                has_api_key = False

        if not has_api_key or not final_text:
            # Execute through Intelligent Dispatcher
            dispatched_tools = intelligent_query_dispatcher(message)
            executed_items = []
            for t_name, t_args in dispatched_tools:
                tools_called_names.append(t_name)
                res = execute_tool_by_name(t_name, t_args)
                tool_details.append(ToolExecutionDetail(
                    tool_name=t_name,
                    arguments=t_args,
                    result=res
                ))
                executed_items.append({"tool_name": t_name, "result": res})

            final_text = synthesize_fallback_response(message, executed_items)

        return AgentChatResponse(
            reply=final_text,
            tools_called=tools_called_names,
            tool_details=tool_details,
            conversation_id=conversation_id
        )

    @classmethod
    async def stream_chat(
        cls,
        message: str,
        conversation_id: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        """
        Asynchronous streaming generator outputting SSE formatted events for real-time frontend display.
        Yields:
        - {"type": "tool_start", "tool_name": "...", "arguments": {...}}
        - {"type": "tool_result", "tool_name": "...", "result": {...}}
        - {"type": "token", "content": "..."}
        - {"type": "done", "reply": "...", "tools_called": [...]}
        """
        # Execute chat logic
        response = await cls.chat(message, conversation_id)

        # 1. Stream tool start & tool result events
        for detail in response.tool_details:
            yield f"data: {json.dumps({'type': 'tool_start', 'tool_name': detail.tool_name, 'arguments': detail.arguments})}\n\n"
            await asyncio.sleep(0.08)
            yield f"data: {json.dumps({'type': 'tool_result', 'tool_name': detail.tool_name, 'result': detail.result})}\n\n"
            await asyncio.sleep(0.08)

        # 2. Stream tokens in small natural batches
        tokens = re.findall(r"\S+|\s+", response.reply)
        token_batch = []
        for idx, t in enumerate(tokens):
            token_batch.append(t)
            if len(token_batch) >= 3 or idx == len(tokens) - 1:
                batch_text = "".join(token_batch)
                yield f"data: {json.dumps({'type': 'token', 'content': batch_text})}\n\n"
                token_batch = []
                await asyncio.sleep(0.02)

        # 3. Stream done event
        yield f"data: {json.dumps({'type': 'done', 'reply': response.reply, 'tools_called': response.tools_called})}\n\n"
