"""
Parkix local ALPR engine.

Runs entirely on the laptop CPU/GPU. It intentionally has no mock path: the
Express backend is responsible for the explicitly labelled simulation mode.
This service refuses to fabricate recognition output.

Pipeline:
  1. YOLOv8n fine-tuned plate detector  -> bounding boxes
  2. Crop each plate region
  3. EasyOCR Indonesian character recognition -> text + confidence
"""

from __future__ import annotations

import os
import re
import threading
import time
from dataclasses import dataclass, field
from typing import Any

import cv2
import numpy as np


@dataclass
class EngineStatus:
    loaded: bool = False
    loading: bool = False
    error: str | None = None
    model_path: str = ""
    model_exists: bool = False
    languages: list[str] = field(default_factory=list)
    gpu: bool = False


class PlateEngine:
    """Lazy-loading, thread-safe local YOLOv8n + EasyOCR pipeline."""

    def __init__(self) -> None:
        self.model_path = os.getenv("YOLO_MODEL_PATH", "models/plate_yolov8n.pt")
        self.confidence = float(os.getenv("YOLO_CONFIDENCE", "0.30"))
        self.image_size = int(os.getenv("YOLO_IMAGE_SIZE", "640"))
        self.languages = [
            item.strip()
            for item in os.getenv("OCR_LANGUAGES", "id,en").split(",")
            if item.strip()
        ]
        self.allowlist = os.getenv(
            "OCR_ALLOWLIST", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        )
        self.use_gpu = os.getenv("EASYOCR_GPU", "false").lower() in {"1", "true", "yes"}
        self._yolo: Any = None
        self._reader: Any = None
        self._lock = threading.Lock()
        self._status = EngineStatus(
            model_path=self.model_path,
            model_exists=os.path.isfile(self.model_path),
            languages=self.languages,
            gpu=self.use_gpu,
        )

    def status(self) -> EngineStatus:
        self._status.model_exists = os.path.isfile(self.model_path)
        return self._status

    def _load(self) -> None:
        with self._lock:
            if self._status.loaded:
                return
            if self._status.loading:
                return
            self._status.loading = True
            self._status.error = None
            try:
                if not os.path.isfile(self.model_path):
                    raise FileNotFoundError(
                        f"Plate detection weights not found at '{self.model_path}'. "
                        "Train a YOLOv8n plate model and place best.pt there. "
                        "Stock COCO yolov8n.pt is not a plate detector."
                    )
                # Imports are delayed so /health can report setup problems clearly.
                from ultralytics import YOLO
                import easyocr

                self._yolo = YOLO(self.model_path, task="detect")
                self._reader = easyocr.Reader(
                    self.languages,
                    gpu=self.use_gpu,
                    verbose=False,
                )
                self._status.loaded = True
            except Exception as exc:  # noqa: BLE001 - propagate readable status
                self._status.error = str(exc)
                raise
            finally:
                self._status.loading = False

    @staticmethod
    def _normalize(text: str) -> str:
        raw = re.sub(r"[^A-Z0-9]", "", text.upper())
        match = re.fullmatch(r"([A-Z]{2})(\d{1,4})([A-Z]{2})", raw)
        if match:
            return f"{match.group(1)} {match.group(2)} {match.group(3)}"
        return raw

    def _crop_plate(self, frame: np.ndarray, box: list[float]) -> np.ndarray:
        height, width = frame.shape[:2]
        x1, y1, x2, y2 = box
        pad_x = max(2, int((x2 - x1) * 0.08))
        pad_y = max(2, int((y2 - y1) * 0.16))
        left = max(0, int(x1) - pad_x)
        top = max(0, int(y1) - pad_y)
        right = min(width, int(x2) + pad_x)
        bottom = min(height, int(y2) + pad_y)
        crop = frame[top:bottom, left:right].copy()
        if crop.size == 0:
            raise ValueError("Detected plate crop was empty.")
        target_width = max(crop.shape[1], 240)
        scale = target_width / crop.shape[1]
        if scale > 1:
            crop = cv2.resize(
                crop,
                (target_width, int(crop.shape[0] * scale)),
                interpolation=cv2.INTER_CUBIC,
            )
        return crop

    def recognize(self, image_bytes: bytes) -> dict[str, Any]:
        started = time.perf_counter()
        if not self._status.loaded:
            self._load()

        frame = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("Could not decode the uploaded image.")

        yolo_started = time.perf_counter()
        results = self._yolo.predict(
            source=frame,
            conf=self.confidence,
            imgsz=self.image_size,
            verbose=False,
        )
        yolo_ms = round((time.perf_counter() - yolo_started) * 1000)

        detections: list[dict[str, Any]] = []
        for result in results:
            boxes = getattr(result, "boxes", None)
            if boxes is None:
                continue
            for box in boxes:
                coords = box.xyxy[0].tolist()
                detections.append(
                    {
                        "box": coords,
                        "detection_confidence": float(box.conf[0]) * 100,
                    }
                )

        if not detections:
            raise LookupError("No license plate region detected in this frame.")

        detections.sort(key=lambda item: item["detection_confidence"], reverse=True)
        candidates: list[dict[str, Any]] = []
        ocr_started = time.perf_counter()

        for detection in detections[:3]:
            crop = self._crop_plate(frame, detection["box"])
            ocr_results = self._reader.readtext(
                crop,
                allowlist=self.allowlist,
                detail=1,
                paragraph=False,
            )
            if not ocr_results:
                continue
            # Sort left-to-right, then concatenate. Keep rates for a weighted score.
            ocr_results.sort(key=lambda item: min(point[0] for point in item[0]))
            raw_text = "".join(item[1] for item in ocr_results)
            weights = [max(0.01, float(item[2])) * max(1, len(item[1])) for item in ocr_results]
            weighted = sum(
                float(item[2]) * weight for item, weight in zip(ocr_results, weights)
            ) / sum(weights)
            candidates.append(
                {
                    "plate": self._normalize(raw_text),
                    "raw_text": raw_text,
                    "confidence": round(weighted * 100, 2),
                    "detection_confidence": round(detection["detection_confidence"], 2),
                    "box": [round(value, 1) for value in detection["box"]],
                    "crop_width": int(crop.shape[1]),
                    "crop_height": int(crop.shape[0]),
                }
            )

        ocr_ms = round((time.perf_counter() - ocr_started) * 1000)
        if not candidates:
            raise LookupError("A plate was detected but OCR returned no characters.")

        best = max(candidates, key=lambda item: item["confidence"])
        best.update(
            {
                "yolo_ms": yolo_ms,
                "ocr_ms": ocr_ms,
                "processing_ms": round((time.perf_counter() - started) * 1000),
                "detections": len(detections),
                "engine": "YOLOv8n + EasyOCR (local laptop)",
                "mode": "hardware",
            }
        )
        return best


engine = PlateEngine()
