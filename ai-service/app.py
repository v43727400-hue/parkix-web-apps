"""
Parkix Python ALPR service.

Local FastAPI wrapper around the YOLOv8n + EasyOCR engine. It is called by the
Express API only, over the loopback interface. Never expose this service
directly to the internet.

Start:
    uvicorn app:app --host 127.0.0.1 --port 8000

Real inference requires a fine-tuned YOLOv8n license plate model. There is no
silent fallback: if weights are missing, /recognize returns HTTP 503. Use the
Express ALPR_MODE=simulation setting when testing the dashboard without models.
"""

from __future__ import annotations

import os
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from alpr_engine import engine

load_dotenv()

MAX_BYTES = 8 * 1024 * 1024
INTERNAL_TOKEN = os.getenv("AI_INTERNAL_TOKEN", "")
ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "http://localhost:4000")

app = FastAPI(
    title="Parkix Local ALPR Service",
    version="1.0.0",
    description="Laptop-local YOLOv8n + EasyOCR inference for Indonesian XX XXXX XX license plates.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[ALLOWED_ORIGIN],
    allow_methods=["GET", "POST"],
    allow_headers=["x-internal-token", "content-type"],
)


def require_internal_token(token: str | None) -> None:
    if INTERNAL_TOKEN and token != INTERNAL_TOKEN:
        raise HTTPException(status_code=401, detail="Invalid internal service token.")


@app.get("/health")
def health() -> dict[str, Any]:
    status = engine.status()
    return {
        "status": "ready" if status.loaded else ("error" if status.error else "available"),
        "mode": "hardware",
        "engine": "YOLOv8n + EasyOCR",
        "model": {
            "path": status.model_path,
            "exists": status.model_exists,
            "loaded": status.loaded,
            "error": status.error,
        },
        "ocr": {
            "languages": status.languages,
            "gpu": status.gpu,
        },
        "message": (
            "Model loaded and ready for local inference."
            if status.loaded
            else "Model will be loaded on the first recognition request."
        ),
    }


@app.post("/recognize")
async def recognize(
    file: UploadFile = File(...),
    x_internal_token: str | None = Header(default=None),
) -> dict[str, Any]:
    require_internal_token(x_internal_token)

    if file.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Only JPEG, PNG or WebP images are supported.")

    payload = await file.read(MAX_BYTES + 1)
    if len(payload) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 8 MB limit.")
    if not payload:
        raise HTTPException(status_code=400, detail="Empty image upload.")

    try:
        result = engine.recognize(payload)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except LookupError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001 - report a safe error to the API
        raise HTTPException(status_code=500, detail=f"Local inference failed: {exc}") from exc

    return result


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app:app",
        host=os.getenv("APP_HOST", "127.0.0.1"),
        port=int(os.getenv("APP_PORT", "8000")),
        reload=False,
    )
