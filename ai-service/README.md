# Parkix Local ALPR Service (Laptop)

Local Python inference service used by the Parkix Express API. It performs **all**
image processing on the laptop that runs the parking system. No cloud inference
and no Raspberry Pi are involved.

## Pipeline

1. **YOLOv8n** detects the license plate region and returns a bounding box.
2. The plate image is cropped and upscaled.
3. **EasyOCR** (Indonesian + English character support) reads the plate.
4. The API layer validates the result against `^[A-Z]{2}\s?\d{1,4}\s?[A-Z]{2}$`
   (any two-letter Indonesian region, 1-4 digits, two-letter suffix).

## Important: model weights

A stock `yolov8n.pt` COCO checkpoint detects vehicles, **not license plates**.
For real deployment you must provide a YOLOv8n model fine-tuned on Indonesian
license plate images:

```bash
# 1. Create a YOLO dataset of Indonesian plates (YOLO format)
#    datasets/plates/images/train, labels/train, etc.

# 2. Fine-tune YOLOv8n on the laptop (or a GPU workstation)
yolo detect train model=yolov8n.pt data=datasets/plates/data.yaml \
  epochs=120 imgsz=640 batch=16 project=runs/plates name=yolov8n-id

# 3. Copy the best weights into the service
mkdir -p models
cp runs/plates/yolov8n-id/weights/best.pt models/plate_yolov8n.pt
```

If the weights are missing, `/recognize` returns HTTP 503. The service never
fabricates recognition output. For UI prototyping without hardware, run the
Express API with `ALPR_MODE=simulation` (clearly labelled in the dashboard).

## Installation

Python 3.10–3.12 is recommended.

```bash
cd ai-service
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env     # Windows
# cp .env.example .env    # macOS / Linux
```

EasyOCR downloads its Indonesian/Latin recognition models on first run.

## Run

```bash
uvicorn app:app --host 127.0.0.1 --port 8000
```

OpenAPI docs: `http://127.0.0.1:8000/docs`

## Endpoints

| Method | Endpoint    | Purpose                                  |
| ------ | ----------- | ---------------------------------------- |
| GET    | `/health`   | Model availability and OCR configuration |
| POST   | `/recognize`| Multipart image → plate + confidence     |

The Express API is the only allowed caller. Set the same `AI_INTERNAL_TOKEN`
in `server/.env` and `ai-service/.env` to authenticate internal requests.

## Response shape

```json
{
  "plate": "BK 9184 TP",
  "raw_text": "BK9184TP",
  "confidence": 97.8,
  "detection_confidence": 94.2,
  "box": [280.4, 240.1, 398.7, 279.6],
  "yolo_ms": 84,
  "ocr_ms": 132,
  "processing_ms": 241,
  "detections": 1,
  "engine": "YOLOv8n + EasyOCR (local laptop)",
  "mode": "hardware"
}
```
