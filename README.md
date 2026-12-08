# VisionClass AI

VisionClass AI is a local, full-stack vehicle image classifier. It serves an
existing, pre-trained PyTorch CNN through a FastAPI backend and a polished
React + TypeScript interface. Upload a vehicle photo and the app returns the
predicted category together with the full softmax probability distribution
across all four classes.

Every prediction comes from a real forward pass of the trained checkpoint — no
mocked results, random scores, or retraining are involved.

## Features

- Drag-and-drop or browse-to-upload image input with client-side size/type checks.
- Server-side validation of content type, upload size, and image integrity.
- Image preview with file name, size, and resolution.
- Predicted class plus a four-class confidence breakdown.
- An "Unknown / Not Recognised" result when the top confidence is below a
  configurable threshold (confidence-based out-of-distribution heuristic).
- Loading, error, empty, and success states.
- In-memory session history of recent classifications.
- Batch classification of up to 12 images at once, with per-file validation and a
  results table showing category, confidence, and status for each image.
- Device-camera capture that sends the captured frame straight to the model.
- Model performance dashboard showing the metrics documented in the original
  notebook. Metrics the notebook never recorded (precision, recall, F1, confusion
  matrix) are shown as unavailable instead of being estimated.
- Responsive layout for desktop and mobile.
- Health endpoint reporting whether the model is loaded and which device is used.

## Technology Stack

**Backend**

- Python 3.12 (3.11+ compatible)
- FastAPI + Uvicorn
- PyTorch + torchvision (CPU by default, optional CUDA)
- Pillow
- Pydantic v2

**Frontend**

- React 19
- Vite 8
- TypeScript
- Tailwind CSS v4
- Lucide React icons

## Project Structure

```
cnn-web-app/
├── model/
│   └── cnn_model.pth              # copy of the original trained checkpoint
├── notebooks/
│   └── training_notebook.ipynb    # copy of the original training notebook
├── backend/
│   ├── app/
│   │   ├── config.py              # paths, class names, preprocessing constants
│   │   ├── model.py               # VehicleCNN reconstruction + checkpoint loader
│   │   ├── preprocessing.py       # notebook-matched image transform
│   │   ├── inference.py           # softmax inference logic
│   │   ├── metrics.py             # documented notebook evaluation results
│   │   ├── schemas.py             # Pydantic response models
│   │   └── main.py                # FastAPI app + endpoints
│   ├── scripts/
│   │   └── verify_model.py        # standalone checkpoint + inference check
│   ├── tests/
│   │   ├── test_model.py
│   │   └── test_api.py
│   ├── conftest.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/            # Hero, UploadDropzone, BatchClassifier,
│   │   │                          # CameraCapture, PerformanceDashboard, ...
│   │   ├── api.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── types.ts
│   │   ├── utils.ts
│   │   └── index.css
│   ├── vite.config.ts
│   └── package.json
├── Bus.jpg · Car.jpg · Truck.jpg · Motorcycle.jpg   # sample images
├── my_cnn.pth                     # original checkpoint (unchanged)
└── cnnresnet (1).ipynb            # original notebook (unchanged)
```

## Model

### Architecture

The model is an exact reconstruction of `VehicleCNN` from the original notebook:

```python
class VehicleCNN(nn.Module):
    def __init__(self, num_classes):
        super().__init__()
        self.model = models.resnet50(weights=None)
        in_features = self.model.fc.in_features
        self.model.fc = nn.Sequential(
            nn.Dropout(0.3),
            nn.Linear(in_features, num_classes),
        )

    def forward(self, x):
        return self.model(x)
```

- Backbone: torchvision ResNet-50 (no pretrained download at runtime).
- Classifier: `Dropout(0.3) -> Linear(2048, 4)`.
- Output: `(batch, 4)` raw logits, converted to probabilities with softmax.
- The ResNet is stored on `self.model`, so checkpoint keys (`model.*`) load
  without renaming.

The checkpoint contains 320 tensors, all prefixed with `model.`. It loads with
`torch.load(..., weights_only=True)` and `strict=True`. Loading, preprocessing,
and inference all match the notebook; the original checkpoint is never modified.

The backend uses `model/cnn_model.pth` when it exists and otherwise falls back to
the tracked `my_cnn.pth`. Both files are byte-identical, and the local copy is
kept out of version control to avoid duplicating a ~91 MB checkpoint.

### Preprocessing

Inference reproduces the notebook pipeline exactly:

```python
Image.open(path).convert("RGB")
transforms.Resize((224, 224))
transforms.ToTensor()
transforms.Normalize(
    mean=[0.485, 0.456, 0.406],
    std=[0.229, 0.224, 0.225],
)
tensor = tensor.unsqueeze(0)   # shape (1, 3, 224, 224)
```

`Resize((224, 224))` forces a square and therefore distorts aspect ratio; this
is intentional and matches training inference behavior. No augmentation is
applied at inference time.

### Class mapping

The notebook used `torchvision.datasets.ImageFolder`, whose class order is
alphabetical. The output index therefore maps as follows:

| Index | Class      | Display     |
|-------|------------|-------------|
| 0     | Bus        | Bus         |
| 1     | Car        | Car         |
| 2     | Truck      | Truck       |
| 3     | motorcycle | Motorcycle  |

The class order is fixed in `backend/app/config.py` and must not be reordered to
match the interface.

> Note: The project brief mentioned three categories, but the supplied
> checkpoint actually has a four-class classifier (`fc.1.weight` is `4 × 2048`).
> The application exposes all four classes the working model supports.

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+ and npm
- Linux/macOS shell (commands below use Linux paths)

### Backend setup

From the project root:

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install --upgrade pip
# CPU-only PyTorch wheels:
backend/.venv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
backend/.venv/bin/pip install -r backend/requirements.txt
```

Verify that the checkpoint loads and real inference works:

```bash
backend/.venv/bin/python backend/scripts/verify_model.py
```

This prints key/shape compatibility, then classifies the four sample images and
prints genuine softmax probabilities. It exits non-zero on failure.

### Frontend setup

```bash
cd frontend
npm install
```

### Run the application

Terminal 1 — backend (port 8000):

```bash
backend/.venv/bin/uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Terminal 2 — frontend (port 5173):

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` requests to
`http://localhost:8000`, so no separate frontend configuration is needed.

### Production build (frontend)

```bash
cd frontend
npm run build
npm run preview
```

Serve the generated `frontend/dist` with any static host, and point `/api` at the
running FastAPI backend.

### Deploying to Vercel (Services)

The repository includes a root `vercel.json` that deploys both apps as one
Vercel project using [Services](https://vercel.com/docs/services):

- `frontend` (Vite) is public at `/`.
- `backend` (FastAPI) is public at `/api/*`. Vercel forwards the original path,
  so `/api/health` reaches the backend unchanged and matches its existing routes.
- **No service bindings are used.** The browser calls the same-origin `/api`
  path through the public rewrite, and a static Vite frontend cannot consume an
  internal service binding. The backend never calls the frontend.

Import the repository in Vercel and deploy (no root-directory override needed).
The relevant deployment assets are:

- `vercel.json` — service definitions, rewrites, and the backend function
  `maxDuration`.
- `backend/model/cnn_model.pth` — the checkpoint bundled inside the backend
  service (a byte-identical copy of `my_cnn.pth`).
- `backend/requirements.txt` — pins CPU-only `torch`/`torchvision` wheels via
  `--extra-index-url https://download.pytorch.org/whl/cpu`.
- `backend/.python-version` — pins Python 3.12 for the backend service.

Leave `VITE_API_BASE_URL` unset on Vercel: requests should stay relative so the
same-origin `/api` rewrite applies. CORS is not needed in this same-origin setup.

The PyTorch backend bundle is roughly 960 MB, above the standard 500 MB Python
function limit, so this project uses
[Large Functions](https://vercel.com/docs/functions/limitations#large-functions-beta)
(up to 5 GB). Enable it by setting `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` in the
Vercel project (new projects are often eligible by default). Alternatively, switch
the `backend` service to `"runtime": "container"` with a Dockerfile.

Vercel caps Function request bodies at about **4.5 MB** by default (the 20 MiB
beta requires a Pro/Enterprise plan with 4 GB functions). Copying images through
the FastAPI function therefore only works for images under that cap. Set the
following project variables so the UI and API reject oversized uploads with a
clear message instead of a platform `413`:

| Variable                 | Value     | Used by        |
|--------------------------|-----------|----------------|
| `MAX_UPLOAD_BYTES`       | `4500000` | backend        |
| `VITE_MAX_UPLOAD_BYTES`  | `4500000` | frontend build |
| `VITE_MAX_REQUEST_BYTES` | `4500000` | frontend build |

`VITE_*` values are inlined at build time, so redeploy after changing them.
Leave them unset locally to keep the 10 MB per-image default and no total cap.

The separate `VITE_API_BASE_URL` / `CORS_ORIGINS` settings remain available if
you instead host the frontend and backend on different domains.

## Configuration

Backend settings are environment variables read in `backend/app/config.py`:

| Variable          | Default                  | Purpose                                   |
|-------------------|--------------------------|-------------------------------------------|
| `MODEL_PATH`            | backend-bundled `model/cnn_model.pth`, then repo-root copies | Path to the trained checkpoint |
| `MAX_UPLOAD_BYTES`      | `10485760` (10 MB)       | Maximum accepted upload size                       |
| `MAX_BATCH_FILES`       | `12`                     | Maximum images accepted per batch request          |
| `DEVICE`                | `auto`                   | `auto`, `cpu`, or `cuda`                           |
| `RECOGNITION_THRESHOLD` | `0.65`                   | Minimum top-class probability before a result is accepted (see "Adjusting the threshold") |

`auto` uses CUDA when available and otherwise falls back to CPU.

Frontend upload limits are environment variables read in `frontend/src/config.ts`
and baked into the build. They default to 10 MB per image with no total request
cap, which is appropriate for local development:

| Variable                 | Default            | Purpose                                             |
|--------------------------|--------------------|-----------------------------------------------------|
| `VITE_MAX_UPLOAD_BYTES`  | `10485760` (10 MB) | Maximum image size accepted by the UI               |
| `VITE_MAX_REQUEST_BYTES` | unset (no cap)     | Maximum combined size of one batch request          |
| `VITE_API_BASE_URL`      | unset (relative)   | Absolute API origin when the backend is on another domain |

When deploying to Vercel, set both size limits to `4500000` so the UI fails fast
before the platform's ~4.5 MB request-body limit returns a bare `413`.

### Unknown / unrecognised images

The CNN is a closed-set four-class classifier: it always returns one of Bus,
Car, Truck, or Motorcycle, and it has no explicit "unknown" class. To avoid
presenting an unrelated image (for example, an animal or a building) as a
confident vehicle, the backend flags a prediction as **not confidently
recognized** when the top softmax probability is below `RECOGNITION_THRESHOLD`
(default `0.65`). The API response still includes the best-guess class and the
full probability distribution, but the UI reports the result as
**Unknown / Not Recognised** and shows the model scores as supporting detail.

This is a confidence-based heuristic, not a reliable OOD detector. A truly
out-of-distribution image can still receive a high softmax score and pass the
check. The same limitation applies to in-distribution mistakes: a real sample
image (`Motorcycle.jpg`) is scored as Truck at roughly 93% confidence, which is
above the default threshold and therefore accepted even though it is wrong. This
is a documented limitation of the approach, not a statement about overall model
accuracy.

#### Adjusting the threshold

`RECOGNITION_THRESHOLD` is read once at backend startup from the environment:

```bash
# Reject more aggressively (more images reported as Unknown)
RECOGNITION_THRESHOLD=0.80 uvicorn app.main:app --reload

# Accept more predictions (fewer Unknown results, but more confident mistakes)
RECOGNITION_THRESHOLD=0.50 uvicorn app.main:app --reload
```

Lower thresholds let more predictions through (including confidently wrong
ones); higher thresholds reject more images but also increase false "Unknown"
results for valid vehicles. There is no value that guarantees correct detection
of every non-vehicle image.

## API

### `GET /api/health`

Reports service and model status.

```json
{
  "status": "ok",
  "model_loaded": true,
  "device": "cpu",
  "classes": ["Bus", "Car", "Truck", "Motorcycle"]
}
```

`status` is `"degraded"` if the model failed to load.

### `GET /api/performance`

Returns the evaluation results documented in the original notebook. This is
static historical data, not a live measurement. The payload includes the best
validation accuracy, test accuracy, per-epoch training history, dataset split
sizes, and an explicit list of metrics that were never recorded.

```bash
curl http://localhost:8000/api/performance
```

Metrics that the notebook did not log (precision, recall, F1-score, confusion
matrix) are returned under `unavailable` with a reason. They are never estimated.

### `POST /api/predict`

Accepts a `multipart/form-data` request with a single `file` field.

```bash
curl -F "file=@Truck.jpg;type=image/jpeg" http://localhost:8000/api/predict
```

Example response (values are actual model output):

```json
{
  "predicted_class": "Truck",
  "confidence": 0.9948912858963013,
  "probabilities": {
    "Bus": 0.002537972992286086,
    "Car": 0.002219252521172166,
    "Truck": 0.9948912858963013,
    "Motorcycle": 0.0003515505522955209
  },
  "recognized": true,
  "is_unknown": false,
  "threshold": 0.65
}
```

`recognized` is `false` (and `is_unknown` is `true`) when `confidence` is below
`threshold`; the UI then reports the result as **Unknown / Not Recognised**.
`probabilities` always contains exactly the four classes and sums to
approximately 1.

### `POST /api/predict/batch`

Accepts up to 12 images in a single `multipart/form-data` request using repeated
`files` fields. Each file is validated and classified independently, so one bad
image does not discard the rest of the batch.

```bash
curl -F "files=@Bus.jpg;type=image/jpeg" \
     -F "files=@Truck.jpg;type=image/jpeg" \
     http://localhost:8000/api/predict/batch
```

```json
{
  "results": [
    {
      "filename": "Bus.jpg",
      "success": true,
      "error": null,
      "predicted_class": "Truck",
      "confidence": 0.5513,
      "probabilities": { "Bus": 0.2393, "Car": 0.1875, "Truck": 0.5513, "Motorcycle": 0.0218 },
      "recognized": false,
      "is_unknown": true,
      "threshold": 0.65
    }
  ],
  "total": 2,
  "succeeded": 1,
  "failed": 1
}
```

The order of `results` matches the order of the uploaded files. Failed items
carry `success: false` and an `error` message.

### Error responses

| Status | Meaning                                             |
|--------|-----------------------------------------------------|
| 400    | Corrupted or unreadable image                       |
| 413    | Upload exceeds the size limit                       |
| 415    | Unsupported content type                            |
| 422    | Missing or malformed request (FastAPI validation)   |
| 500    | Unexpected inference failure                        |
| 503    | Model unavailable                                   |

Errors use the standard FastAPI shape: `{"detail": "..."}`.

## Testing

### Backend

```bash
backend/.venv/bin/python -m pytest backend/tests -v
```

- `test_model.py`: checkpoint/architecture key parity, strict loading, eval mode,
  preprocessing tensor shape, forward-pass output shape, probability sums, and the
  confidence threshold gate (valid image above threshold, low-confidence image
  reported as unknown, and a high-confidence-but-wrong sample documenting the
  limitation).
- `test_api.py`: health, valid upload, unknown result below threshold, unsupported
  type, corrupt image, oversized upload, repeated predictions, exactly four
  probabilities, documented performance payload, batch success, per-file batch
  failures, and batch limits.

### Frontend

```bash
cd frontend
npm run lint
npm run typecheck
npm run build
```

## Known Limitations

- The model was trained on a small vehicle dataset; the four provided sample
  images are used only to confirm that real inference works, not to measure
  accuracy. No accuracy metric is claimed here.
- The classifier supports exactly four classes: Bus, Car, Truck, Motorcycle.
  Other vehicle types, heavy occlusion, or very unusual angles may be classified
  incorrectly.
- The "Unknown / Not Recognised" result is driven by a softmax-confidence
  heuristic. It catches low-confidence predictions but cannot guarantee detection
  of every unrelated image; some out-of-distribution inputs can still be scored
  with high confidence. Confident but incorrect predictions are also accepted —
  for example, the bundled `Motorcycle.jpg` is scored as Truck at roughly 93%.
  See "Adjusting the threshold" above.
- `Resize((224, 224))` distorts aspect ratio. This preserves training-time
  behavior but is not ideal for all photos.
- The performance dashboard only reports what the original notebook logged: best
  validation accuracy (96.67%) and test accuracy (83%), plus per-epoch train/val
  accuracy and loss. Precision, recall, F1-score, and a confusion matrix were
  never recorded, so they are shown as unavailable rather than computed or
  invented.
- Inference runs on CPU by default. The batch endpoint processes images
  sequentially and caps each request at 12 images (`MAX_BATCH_FILES`).
- When hosted on Vercel, request bodies are limited to about 4.5 MB by the
  platform. Set `MAX_UPLOAD_BYTES`, `VITE_MAX_UPLOAD_BYTES`, and
  `VITE_MAX_REQUEST_BYTES` to `4500000` as described in the deployment section;
  larger images or batches are rejected client-side with a clear message. The
  20 MiB request-body beta is not available on the Hobby plan.
- Camera capture requires a secure context (localhost or HTTPS) and a browser
  that supports `getUserMedia`. Permission prompts are handled by the browser.
- Session history, batch results, and image previews live in browser memory only;
  nothing is written to disk, and they clear on reload.
- There is no authentication or rate limiting; this project is intended to run
  locally for demonstration.
