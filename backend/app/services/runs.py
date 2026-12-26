"""Simulation run access rules: the owner, any Doctor, or any Admin may read a run."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.models import Role, Share, SimulationRun, User, UserStatus

MAX_SAVED_RUNS_PER_USER = 100


def has_active_share(db: Session, run_id: int, doctor_id: int) -> bool:
    return (
        db.scalar(
            select(Share.id).where(
                Share.run_id == run_id, Share.doctor_id == doctor_id, Share.revoked_at.is_(None)
            )
        )
        is not None
    )


def get_readable_run(db: Session, user: User, run_id: int) -> SimulationRun:
    """Return the run or answer 404, so another person's run is never confirmed to exist."""
    run = db.get(SimulationRun, run_id)
    allowed = run is not None and (
        run.owner_id == user.id or user.role == Role.ADMIN or user.role == Role.DOCTOR
    )
    if run is None or not allowed:
        raise ApiError(404, "not_found", "Result not found")
    return run


def get_owned_run(db: Session, user: User, run_id: int) -> SimulationRun:
    run = db.get(SimulationRun, run_id)
    if run is None or run.owner_id != user.id:
        raise ApiError(404, "not_found", "Result not found")
    return run


def get_verified_doctor(db: Session, doctor_id: int) -> User:
    doctor = db.get(User, doctor_id)
    if doctor is None or doctor.role != Role.DOCTOR or doctor.status != UserStatus.ACTIVE:
        raise ApiError(404, "not_found", "Doctor not found")
    return doctor
