# Detection model contract (PROPOSAL for the team to confirm)

The team has not shared any detail about its detection model. Nothing here describes that model.
This is only the shape the website will accept so the model can be connected without redesign.

## Socket
- Backend: `app/services/detection.py` defines the `DetectionProvider` protocol and `DetectionResult`.
- Setting: `MODEL_PROVIDER=none` (default). With `none` the UI shows "Model not connected yet" in both
  languages. No provider that claims to detect anything is shipped.
- `GET /api/model/status` returns `{"provider": "none", "connected": false}`.

## Proposed input
An image (PNG or JPEG bytes) or a simulation snapshot, plus its content type.

## Proposed output (`DetectionResult`)
| Field | Type | Meaning |
|---|---|---|
| `regions[]` | list | Detected regions |
| `regions[].label` | string | Class, mapped to the site's cell states (healthy, suspected, cancer, ...) |
| `regions[].confidence` | float 0..1 | Model confidence |
| `regions[].box` | x, y, width, height | Bounding box in input pixels (a mask could be added) |
| `model_version` | string | Version reported by the model |
| `processing_ms` | float | Processing time |

The sample result view already uses the same shape (`RunResult.cells` with a state per cell and
`model_version`), so a real result can be drawn by the same map, legend, timeline and export code.

## To confirm with the team
Input format, class list and names, whether masks are returned, expected image size, and where the
model runs (same server, separate service).
