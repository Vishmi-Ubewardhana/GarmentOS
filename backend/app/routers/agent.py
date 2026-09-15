from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from typing import Dict, Any, List

from app.agent.schemas import (
    AgentChatRequest,
    AgentChatResponse,
    ToolExecutionDetail
)
from app.agent.agent import GarmentOSAgent, langchain_tools
from app.agent.tools import execute_tool_by_name, TOOL_MAPPING

router = APIRouter()


# =====================================================================
# AGENT CHAT (SYNCHRONOUS)
# =====================================================================

@router.post("/chat", response_model=AgentChatResponse)
async def chat_agent(payload: AgentChatRequest):
    """
    Standard synchronous chat endpoint for GarmentOS AI Agent.
    Invokes tools dynamically and returns synthesized managerial response.
    """
    try:
        response = await GarmentOSAgent.chat(
            message=payload.message,
            conversation_id=payload.conversation_id
        )
        return response
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Agent failed to process request: {str(e)}"
        )


# =====================================================================
# AGENT CHAT (STREAMING VIA SSE)
# =====================================================================

@router.post("/chat/stream")
async def stream_agent_chat(payload: AgentChatRequest):
    """
    Server-Sent Events (SSE) streaming endpoint for GarmentOS AI Agent.
    Streams tool_start, tool_result, token chunks, and final completion in real time.
    """
    return StreamingResponse(
        GarmentOSAgent.stream_chat(
            message=payload.message,
            conversation_id=payload.conversation_id
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


# =====================================================================
# LIST ALL 12 TOOLS
# =====================================================================

@router.get("/tools")
def list_agent_tools() -> Dict[str, Any]:
    """
    Returns specifications and schema definitions for all 12 operational tools.
    """
    tool_list = []
    for t in langchain_tools:
        args_schema = {}
        if hasattr(t, "args_schema") and t.args_schema:
            args_schema = t.args_schema.model_json_schema()

        tool_list.append({
            "name": t.name,
            "description": t.description,
            "schema": args_schema
        })

    return {
        "count": len(tool_list),
        "tools": tool_list
    }


# =====================================================================
# DIRECT TOOL INVOCATION
# =====================================================================

@router.post("/tools/{tool_name}")
def call_tool_directly(tool_name: str, arguments: Dict[str, Any] = {}) -> Dict[str, Any]:
    """
    Directly invokes any of the 12 tools by name with keyword arguments.
    Enables manual testing and microservice-level orchestration.
    """
    if tool_name not in TOOL_MAPPING:
        raise HTTPException(
            status_code=404,
            detail=f"Tool '{tool_name}' not found. Available: {list(TOOL_MAPPING.keys())}"
        )

    try:
        result = execute_tool_by_name(tool_name, arguments)
        return {
            "tool_name": tool_name,
            "arguments": arguments,
            "result": result
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Execution of '{tool_name}' failed: {str(e)}"
        )
