"""Vercel entry point: serves the FastAPI app under /api."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.main import get_app  # noqa: E402

app = get_app()
