import json
import logging
import os
import re

import requests

logger = logging.getLogger("chatbot.gemini")


class GeminiService:
    def __init__(self) -> None:
        self.api_key = os.getenv("GEMINI_API_KEY").strip()
        self.model = os.getenv("GEMINI_MODEL").strip()
        self.timeout = float(os.getenv("GEMINI_TIMEOUT"))
        self.session = requests.Session()
        self.url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"

    def generate_diagnosis(self, symptoms: str) -> dict[str, list[str]]:
        if not self.api_key:
            raise RuntimeError("Missing Gemini API key")

        prompt = (
            "You are a healthcare assistant. "
            "Never claim certainty. Mention only possible conditions. "
            "Respond with ONLY a JSON object (no markdown, no explanation) "
            "with keys \"possible_conditions\" (list of strings) and \"recommendations\" (list of strings). "
            "Keep it concise.\n"
            f"Symptoms: {symptoms}"
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 1024,
            },
        }

        logger.info("Calling Gemini  model=%s  timeout=%ss", self.model, self.timeout)
        response = self.session.post(
            self.url,
            headers={"X-goog-api-key": self.api_key},
            json=payload,
            timeout=self.timeout,
        )
        response.raise_for_status()

        data = response.json()
        text_parts = data["candidates"][0]["content"]["parts"]
        # Filter out thinking-only parts (thoughtSignature with no useful text)
        raw_text = "".join(
            part.get("text", "") for part in text_parts
            if part.get("text", "").strip()
        ).strip()
        if not raw_text:
            raise ValueError("Empty Gemini response")

        logger.debug("Raw Gemini text: %s", raw_text[:300])
        cleaned = re.sub(r"^```json\s*|^```\s*$", "", raw_text, flags=re.MULTILINE).strip()
        match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
        if not match:
            raise ValueError(f"No JSON found in Gemini response: {cleaned[:100]}")
        parsed = json.loads(match.group(0))

        conditions = parsed.get("possible_conditions") or []
        recommendations = parsed.get("recommendations") or []
        if not conditions or not recommendations:
            raise ValueError("Incomplete Gemini response")

        logger.info("Gemini OK  conditions=%d  recommendations=%d", len(conditions), len(recommendations))
        return {
            "possible_conditions": [str(item).strip() for item in conditions if str(item).strip()],
            "recommendations": [str(item).strip() for item in recommendations if str(item).strip()],
        }
