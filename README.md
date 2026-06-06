# Care Compass

A healthcare symptom checker built with FastAPI and the Gemini API. Users describe their symptoms in plain language and receive AI-generated guidance including possible conditions and recommendations. Every response is clearly labeled with its source — either Gemini or a local rule-based fallback that kicks in automatically when the API is unavailable.

The frontend is a single-page app with four screens: an overview, a symptom intake form with live results, a conversation history viewer, and a safety/disclaimers page. All conversation data is stored in memory and resets on server restart. This is an informational tool only — not a substitute for professional medical advice.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file:

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-flash-latest
GEMINI_TIMEOUT=8
```

## Run

```bash
uvicorn app:app --reload
```

Open [http://127.0.0.1:8000/ui](http://127.0.0.1:8000/ui) for the web interface or [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) for the API docs.
