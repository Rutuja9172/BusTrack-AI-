from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.core.websocket_manager import manager

router = APIRouter(tags=["Live Bus Tracking"])


@router.websocket("/ws/bus/{bus_id}")
async def bus_tracking(websocket: WebSocket, bus_id: int):
    await manager.connect(bus_id, websocket)

    try:
        while True:
            await websocket.receive_text()

    except WebSocketDisconnect:
        manager.disconnect(bus_id, websocket)

    except Exception:
        manager.disconnect(bus_id, websocket)