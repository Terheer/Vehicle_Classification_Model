# VisionClass AI — Implementation Plan

Status: Approved
Class set: Bus, Car, Truck, Motorcycle (4 classes)

## Confirmed decisions

- Expose all 4 classes supported by the checkpoint.
- Reconstruct ResNet-50 with `weights=None` and load the existing checkpoint (architecture/keys unchanged; no network download).
- Copy the original model and notebook into `model/` and `notebooks/`; originals remain untouched.
- Use `backend/.venv` with CPU PyTorch.
- Use the root sample images (`Bus.jpg`, `Car.jpg`, `Truck.jpg`, `Motorcycle.jpg`) for Phase 3 validation.
- No retraining, no checkpoint modification, no fabricated predictions/metrics.

## Phase 1 findings (summary)

- Architecture: `VehicleCNN` wrapping `torchvision.models.resnet50`, with
  `fc = nn.Sequential(nn.Dropout(0.3), nn.Linear(2048, num_classes))` and `num_classes=4`.
- Forward pass: `return self.model(x)`.
- Preprocessing (inference): `Image.open(...).convert("RGB")` →
  `transforms.Resize((224, 224))` → `transforms.ToTensor()` →
  `transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])`.
- Input shape: `(1, 3, 224, 224)`.
- Class-to-index mapping (from `ImageFolder` alphabetical order):
  `0 -> Bus`, `1 -> Car`, `2 -> Truck`, `3 -> motorcycle` (display: Motorcycle).
- Checkpoint: plain `OrderedDict` state dict, 320 entries, all keys prefixed `model.`,
  final layer `model.fc.1.weight` = `(4, 2048)`, `model.fc.1.bias` = `(4,)`.
- Checkpoint integrity: ZIP CRC OK; all 320 storages present; sizes match shapes;
  file size matches the notebook's downloaded size (94,375,673 bytes).

## Target structure

```
model/cnn_model.pth                  # copy of original checkpoint
notebooks/training_notebook.ipynb    # copy of original notebook
backend/
  .venv/
  app/
    __init__.py
    config.py
    model.py
    preprocessing.py
    inference.py
    schemas.py
    main.py
  scripts/verify_model.py
  tests/
    test_model.py
    test_api.py
  requirements.txt
frontend/src/                        # migrate to TypeScript
  main.tsx
  App.tsx
  api.ts
  types.ts
  components/
    Hero.tsx
    UploadDropzone.tsx
    ImagePreview.tsx
    PredictionResult.tsx
    ConfidenceBreakdown.tsx
    HistoryPanel.tsx
README.md
```

## Phase 2 — Model reconstruction (backend)

- `config.py`: `MODEL_PATH=model/cnn_model.pth` (env-overridable), `CLASS_NAMES=["Bus","Car","Truck","Motorcycle"]`,
  `IMAGE_SIZE=224`, ImageNet mean/std, max upload size.
- `model.py`: exact `VehicleCNN` shape — `resnet50(weights=None)`,
  `fc=Sequential(Dropout(0.3), Linear(2048,4))`, `self.model` wrapper (keeps `model.*` keys).
  Load with `torch.load(..., map_location, weights_only=True)` + `strict=True`, then `.eval()`.
  CPU default, GPU optional. No architecture change.
- `preprocessing.py`: PIL → `.convert("RGB")` → `Resize((224,224))` → `ToTensor()` →
  `Normalize(ImageNet)` (exact notebook pipeline; aspect distortion preserved).
- `inference.py`: `torch.inference_mode()`, softmax over 4 logits, return real probabilities + argmax.
- `schemas.py`: Pydantic v2 response (`predicted_class`, `confidence`, `probabilities` for all 4).
- `main.py`: load model once in FastAPI lifespan; `GET /api/health` (reports model loaded);
  `POST /api/predict` with content-type/size/corruption validation, decode via Pillow,
  run inference in a threadpool, structured errors (400/413/415/422/500), CORS for `localhost:5173`.

## Phase 3 — Independent inference gate (no API/UI yet)

- `scripts/verify_model.py`: build model, assert 320/320 keys load, print key/shape mismatch check,
  classify `Bus.jpg`, `Car.jpg`, `Truck.jpg`, `Motorcycle.jpg`, print full softmax + sums.
  This must pass before moving on.
- `tests/test_model.py`: key compatibility, strict load, output shape `(1,4)`, probabilities sum ≈1, eval mode.

## Phase 4 — Backend completion + tests

- `tests/test_api.py` (TestClient): health, valid image, invalid type, corrupt image,
  oversized file, repeated calls, exactly 4 probabilities.

## Phase 5 — Frontend (TypeScript, polished UI)

- Migrate Vite scaffold to TypeScript (`tsconfig`, `main.tsx`, `App.tsx`, `types.ts`, `api.ts`);
  add `lucide-react`.
- Components: logo/nav, hero, drag-and-drop upload + browse, image preview, classify button,
  loading state, results (predicted class, confidence %, 4-class breakdown bars), session history,
  reset/classify-another, accessible markup, responsive.
- Design direction: deep navy/charcoal + blue/violet accent, clean typography, restrained animations
  (load the `designing-frontend-interfaces` skill during this phase).
- `api.ts` calls `/api` (Vite proxy already configured).

## Phase 6 — Integration

- Wire uploads → `/api/predict`; real results only; graceful API/error handling; repeated classifications.

## Phase 7 — Final validation

- Test all 4 sample images end-to-end; run `pytest`, `npm run lint`, `npm run build`;
  verify correct/consistent predictions and responsive layout.

## Phase 8 — Docs

- `README.md`: overview, features, stack, structure, setup (venv + CPU torch install, frontend),
  run commands, model architecture, preprocessing, class mapping, API docs, tests, known limitations
  (small dataset, 4 classes, `Resize((224,224))` distortion, CPU inference). No fabricated metrics.

## Verification commands

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
backend/.venv/bin/pip install -r backend/requirements.txt
backend/.venv/bin/python backend/scripts/verify_model.py
backend/.venv/bin/python -m pytest backend/tests -v
cd frontend && npm install && npm run lint && npm run build
```

## Notes / limitations

- Model outputs 4 classes; UI shows all four with index order `Bus=0, Car=1, Truck=2, Motorcycle=3`.
- Checkpoint verified structurally (320 keys, shapes, CRC); runtime strict-load confirmation happens in Phase 2.
- Copying creates a ~94 MB duplicate; originals remain untouched.
- No external services, API keys, or database required. Runtime is fully local.
