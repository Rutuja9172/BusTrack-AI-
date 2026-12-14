
import asyncio
import websockets


async def main():
    uri = "ws://127.0.0.1:8000/ws/bus/1"

    print("Connecting passenger to Bus ID 1...")

    async with websockets.connect(uri) as websocket:
        print("Passenger connected successfully!")
        print("Waiting for GPS update...")

        message = await websocket.recv()

        print("Received GPS update:")
        print(message)


asyncio.run(main())
