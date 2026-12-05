from datetime import UTC, datetime
from typing import Annotated, Any

import aiosqlite
from fastapi import APIRouter, Body, Request, status

router = APIRouter(tags=["logs"])


@router.post("/log", status_code=status.HTTP_201_CREATED)
async def create_log(
    message: Annotated[str, Body(media_type="text/plain")],
    request: Request,
) -> dict[str, int]:
    database: aiosqlite.Connection = request.app.state.database
    async with database.execute(
        "INSERT INTO logs (message, created_at) VALUES (?, ?)",
        (message[:2048], datetime.now(UTC).isoformat()),
    ) as cursor:
        await database.commit()
        return {"id": cursor.lastrowid}

@router.get("/log-show", status_code=status.HTTP_200_OK)
async def get_logs(request: Request, password: str | None = None) -> list[dict[str, Any]]:
    if password != request.app.state.log_password:
        return []

    database: aiosqlite.Connection = request.app.state.database
    async with database.execute("SELECT * FROM logs ORDER BY created_at DESC") as cursor:
        rows = await cursor.fetchall()
        return [
            {"id": row[0], "message": row[1], "created_at": row[2]} for row in rows
        ]