from copy import deepcopy
from typing import Any

memory_db: dict[str, list[dict[str, Any]]] = {}


def save_chat(user_id: str, symptoms: str, response: dict[str, Any] | None = None) -> dict[str, Any]:
    chats = memory_db.setdefault(user_id, [])
    if response and chats and chats[-1]["symptoms"] == symptoms and chats[-1]["response"] is None:
        chats[-1]["response"] = response
        return deepcopy(chats[-1])

    record = {"symptoms": symptoms, "response": response}
    chats.append(record)
    return deepcopy(record)


def get_history(user_id: str) -> list[dict[str, Any]]:
    return deepcopy(memory_db.get(user_id, []))
