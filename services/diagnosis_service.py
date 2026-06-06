import logging

from db.memory_db import get_history, save_chat
from models.schemas import ChatResponse
from services.fallback_service import generate_fallback_response
from services.gemini_service import GeminiService

logger = logging.getLogger("chatbot.diagnosis")

DISCLAIMER = (
    "This chatbot is informational only and not a substitute for professional medical advice."
)


class DiagnosisService:
    def __init__(self) -> None:
        self.gemini_service = GeminiService()

    def diagnose(self, user_id: str, symptoms: str) -> ChatResponse:
        cleaned_symptoms = symptoms.strip()
        save_chat(user_id, cleaned_symptoms)

        source = "gemini"
        try:
            result = self.gemini_service.generate_diagnosis(cleaned_symptoms)
        except Exception as exc:
            logger.warning("Gemini unavailable, using fallback: %s", exc)
            source = "fallback"
            result = generate_fallback_response(cleaned_symptoms)

        diagnosis = ", ".join(result["possible_conditions"][:2]) or "General illness"
        response = ChatResponse(
            diagnosis=diagnosis,
            recommendations=result["recommendations"][:3],
            source=source,
            disclaimer=DISCLAIMER,
        )
        save_chat(user_id, cleaned_symptoms, response.model_dump())
        return response

    def get_history(self, user_id: str) -> list[dict]:
        return get_history(user_id)
