import asyncio
import json
from app.agent.agent import GarmentOSAgent


# Sample Manager Queries to test
QUERIES = [
    "How is the factory performing today?",
    "Which production line had the worst efficiency this week?",
    "What fabrics are running low?",
    "Who is absent today in the sewing department?",
    "When will the ZARA order be completed?",
    "Which machine has the highest risk of breakdown?",
    "What is the HR policy on maternity leave?",
    "Which workers have been doing too much overtime?",
    "What is the total payroll for this month?"
]


async def test_agent_synchronous():
    """Test the synchronous agent interface (fallback mode is used if no API key)."""
    response = await GarmentOSAgent.chat("How is the factory performing today?")
    assert response is not None
    assert response.reply != ""
    # Should have called KPI dashboard
    assert len(response.tools_called) > 0
    assert "get_kpi_dashboard" in response.tools_called


async def test_agent_all_queries_fallback():
    """Test the offline fallback dispatcher parses intents correctly."""
    for query in QUERIES:
        response = await GarmentOSAgent.chat(query)
        assert response.reply != ""
        assert len(response.tools_called) > 0
        
    # Edge cases (empty string, random string)
    res_empty = await GarmentOSAgent.chat("")
    assert res_empty.reply != ""
    assert "get_kpi_dashboard" in res_empty.tools_called
    
    res_random = await GarmentOSAgent.chat("asdlfkjasdlfjk")
    assert res_random.reply != ""
    assert len(res_random.tools_called) > 0


async def test_agent_streaming():
    """Test the SSE generator yields correct token shapes."""
    gen = GarmentOSAgent.stream_chat("What fabrics are running low?")
    has_tool_start = False
    has_token = False
    
    async for chunk in gen:
        assert chunk.startswith("data: ")
        data = json.loads(chunk[6:])
        if data["type"] == "tool_start":
            has_tool_start = True
        elif data["type"] == "token":
            has_token = True
            
    assert has_tool_start
    assert has_token

async def main():
    print("Testing synchronous agent...")
    await test_agent_synchronous()
    print("Testing offline fallback for all queries...")
    await test_agent_all_queries_fallback()
    print("Testing streaming agent...")
    await test_agent_streaming()
    print("All tests passed!")

if __name__ == "__main__":
    asyncio.run(main())
