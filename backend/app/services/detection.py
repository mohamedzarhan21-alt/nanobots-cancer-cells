"""Socket for the team's detection model. No provider ships with this sample.

The contract below is a PROPOSAL for the team to confirm (see docs/model-contract.md).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal, Protocol

RegionClass = str


@dataclass(frozen=True)
class BoundingBox:
    """Pixel box in the input image: top-left corner plus size."""

    x: float
    y: float
    width: float
    height: float


@dataclass(frozen=True)
class DetectedRegion:
    label: RegionClass
    confidence: float
    box: BoundingBox


@dataclass(frozen=True)
class DetectionResult:
    regions: list[DetectedRegion] = field(default_factory=list)
    model_version: str = ""
    processing_ms: float = 0.0


class DetectionProvider(Protocol):
    """Anything that can turn an image or simulation snapshot into regions."""

    def detect(self, payload: bytes, *, content_type: str) -> DetectionResult: ...


@dataclass(frozen=True)
class ModelStatus:
    provider: Literal["none"]
    connected: bool


def get_provider(name: str) -> DetectionProvider | None:
    """Resolve the configured provider. `none` means the model is not connected."""
    if name == "none":
        return None
    raise ValueError(f"Unknown detection provider: {name}")


def model_status(name: str) -> ModelStatus:
    provider = get_provider(name)
    return ModelStatus(provider="none", connected=provider is not None)
