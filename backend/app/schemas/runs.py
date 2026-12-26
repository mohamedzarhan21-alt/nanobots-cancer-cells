"""Schemas for simulation runs, shares and comments. Result payloads are size-bounded."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

RunName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
ScenarioId = Literal["small_tumor", "large_tumor", "scattered_cells", "lung_ct_sample"]
CellState = Literal["healthy", "suspected", "cancer", "targeted", "treated", "affected"]


class SimulationParameters(BaseModel):
    """Bounds are enforced here so the server never stores or hands out absurd values."""

    scenario: ScenarioId
    seed: Annotated[int, Field(ge=0, le=2**32 - 1)]
    nanobot_count: Annotated[int, Field(ge=1, le=300)] = 60
    speed: Annotated[float, Field(ge=0.25, le=4.0)] = 1.0
    healthy_hit_chance: Annotated[float, Field(ge=0.0, le=0.5)] = 0.05
    max_ticks: Annotated[int, Field(ge=100, le=5000)] = 1500


class PrepareIn(BaseModel):
    scenario: ScenarioId
    seed: Annotated[int, Field(ge=0, le=2**32 - 1)] | None = None
    nanobot_count: Annotated[int, Field(ge=1, le=300)] = 60
    speed: Annotated[float, Field(ge=0.25, le=4.0)] = 1.0
    healthy_hit_chance: Annotated[float, Field(ge=0.0, le=0.5)] = 0.05


class CellPoint(BaseModel):
    x: float
    y: float
    state: CellState


class TimelinePoint(BaseModel):
    tick: Annotated[int, Field(ge=0)]
    targeted: Annotated[int, Field(ge=0)]
    treated: Annotated[int, Field(ge=0)]
    affected: Annotated[int, Field(ge=0)]


class RunSummary(BaseModel):
    cancer_total: Annotated[int, Field(ge=0, le=5000)]
    cancer_reached: Annotated[int, Field(ge=0, le=5000)]
    cancer_treated: Annotated[int, Field(ge=0, le=5000)]
    healthy_total: Annotated[int, Field(ge=0, le=5000)]
    healthy_affected: Annotated[int, Field(ge=0, le=5000)]
    ticks: Annotated[int, Field(ge=0, le=5000)]


Unit = Annotated[float, Field(ge=0.0, le=1.0)]
ImageUrl = Annotated[str, StringConstraints(pattern=r"^/samples/[a-z0-9-]+\.jpg$")]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{1,40}$")]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)]


class ImagingRegion(BaseModel):
    """A marked area, with the box given as fractions of the image size."""

    id: Slug
    kind: Literal["tumor", "lung_field"]
    x: Unit
    y: Unit
    w: Unit
    h: Unit


class ImagingResult(BaseModel):
    """Imaging sample result. `is_sample` is always true: no detection model exists yet."""

    sample_id: Slug
    image_url: ImageUrl
    cancer_type: Slug | None = None
    grade: ShortText | None = None
    stage: ShortText | None = None
    regions: Annotated[list[ImagingRegion], Field(max_length=20)]
    is_sample: Literal[True] = True
    annotation_source: Literal["hand_marked_sample"] = "hand_marked_sample"


class RunResult(BaseModel):
    kind: Literal["simulation", "imaging"] = "simulation"
    summary: RunSummary = Field(
        default_factory=lambda: RunSummary(
            cancer_total=0,
            cancer_reached=0,
            cancer_treated=0,
            healthy_total=0,
            healthy_affected=0,
            ticks=0,
        )
    )
    timeline: Annotated[list[TimelinePoint], Field(max_length=400)] = []
    cells: Annotated[list[CellPoint], Field(max_length=3000)] = []
    imaging: ImagingResult | None = None
    model_version: str = "sample-simulation-1"

    @model_validator(mode="after")
    def imaging_needs_details(self) -> RunResult:
        if self.kind == "imaging" and self.imaging is None:
            raise ValueError("imaging result needs imaging details")
        return self


class RunCreate(BaseModel):
    name: RunName
    parameters: SimulationParameters
    result: RunResult


class RunRename(BaseModel):
    name: RunName


class RunListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    scenario: str
    seed: int
    created_at: datetime
    result_json: dict[str, object]


class RunDetail(BaseModel):
    id: int
    name: str
    scenario: str
    seed: int
    parameters: dict[str, object]
    result: dict[str, object]
    created_at: datetime
    owner_name: str
    owner_email: str | None = None
    is_owner: bool


class ShareIn(BaseModel):
    doctor_id: int


class ShareOut(BaseModel):
    doctor_id: int
    doctor_name: str
    created_at: datetime


class SharedRunItem(BaseModel):
    run_id: int
    name: str
    scenario: str
    owner_name: str
    shared_at: datetime


class CommentIn(BaseModel):
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


class CommentOut(BaseModel):
    id: int
    author_name: str
    body: str
    created_at: datetime


class StaffRunItem(BaseModel):
    """One user's result as listed for Doctors and Admins, with the owner's account name."""

    run_id: int
    name: str
    scenario: str
    created_at: datetime
    owner_id: int
    owner_name: str
    owner_email: str
    kind: str
    cancer_type: str | None = None
    grade: str | None = None
    stage: str | None = None
