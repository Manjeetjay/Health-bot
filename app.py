import logging
from pathlib import Path
from time import time

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from models.schemas import ChatRequest, HistoryResponse
from services.diagnosis_service import DiagnosisService

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger("chatbot")

BASE_DIR = Path(__file__).resolve().parent
START_TIME = time()

app = FastAPI(title="Healthcare Symptom Chatbot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

diagnosis_service = DiagnosisService()
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


@app.get("/")
def health_check() -> dict[str, str]:
    uptime = int(time() - START_TIME)
    return {"status": "running", "uptime_seconds": str(uptime)}


@app.get("/ui")
def ui() -> FileResponse:
    return FileResponse(BASE_DIR / "static" / "index.html")


@app.post("/chat")
def chat(payload: ChatRequest):
    try:
        result = diagnosis_service.diagnose(payload.user_id, payload.symptoms)
        logger.info("Chat OK  user=%s  source=%s", payload.user_id, result.source)
        return result
    except Exception:
        logger.exception("Chat failed for user=%s", payload.user_id)
        return JSONResponse(
            status_code=500,
            content={"error": "Unable to generate diagnosis"},
        )


@app.post("/history/{user_id}", response_model=HistoryResponse)
def history(user_id: str) -> HistoryResponse:
    return HistoryResponse(user_id=user_id, history=diagnosis_service.get_history(user_id))
