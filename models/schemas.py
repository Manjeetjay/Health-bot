from typing import Any

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    user_id: str = Field(..., min_length=1)
    symptoms: str = Field(..., min_length=3)


class ChatResponse(BaseModel):
    diagnosis: str
    recommendations: list[str]
    source: str
    disclaimer: str


class HistoryItem(BaseModel):
    symptoms: str
    response: dict[str, Any] | None = None


class HistoryResponse(BaseModel):
    user_id: str
    history: list[HistoryItem]
