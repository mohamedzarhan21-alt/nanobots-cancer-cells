"""Simulation runs, sharing with Doctors and Doctor comments."""

from __future__ import annotations

import secrets

from fastapi import APIRouter
from sqlalchemy import func, select

from app.core.db import utcnow
from app.core.deps import CurrentUser, DbSession, DoctorUser, StaffUser
from app.core.errors import ApiError
from app.models import Comment, Role, Share, SimulationRun, User, UserStatus
from app.schemas.common import DoctorBrief
from app.schemas.runs import (
    CommentIn,
    CommentOut,
    PrepareIn,
    RunCreate,
    RunDetail,
    RunListItem,
    RunRename,
    SharedRunItem,
    ShareIn,
    ShareOut,
    SimulationParameters,
    StaffRunItem,
)
from app.services import runs as run_rules
from app.services.logs import record_audit

router = APIRouter(prefix="/api", tags=["runs"])


@router.post("/simulations/prepare")
def prepare_simulation(body: PrepareIn, user: CurrentUser) -> SimulationParameters:
    """Validate the chosen options and return the exact parameters the run must use."""
    seed = body.seed if body.seed is not None else secrets.randbelow(2**32)
    return SimulationParameters(**body.model_dump(exclude={"seed"}), seed=seed)


@router.post("/runs", status_code=201)
def save_run(body: RunCreate, user: CurrentUser, db: DbSession) -> RunDetail:
    saved = db.scalar(
        select(func.count()).select_from(SimulationRun).where(SimulationRun.owner_id == user.id)
    )
    if (saved or 0) >= run_rules.MAX_SAVED_RUNS_PER_USER:
        raise ApiError(409, "run_limit", "You reached the limit of saved results")
    run = SimulationRun(
        owner_id=user.id,
        name=body.name,
        scenario=body.parameters.scenario,
        seed=body.parameters.seed,
        parameters=body.parameters.model_dump(),
        result_json=body.result.model_dump(),
    )
    db.add(run)
    db.commit()
    return _detail(run, user)


@router.get("/runs")
def list_runs(user: CurrentUser, db: DbSession) -> list[RunListItem]:
    rows = db.scalars(
        select(SimulationRun)
        .where(SimulationRun.owner_id == user.id)
        .order_by(SimulationRun.created_at.desc())
    )
    return [RunListItem.model_validate(row) for row in rows]


def _detail(
    run: SimulationRun, viewer: User, owner_name: str | None = None, owner_email: str | None = None
) -> RunDetail:
    return RunDetail(
        id=run.id,
        name=run.name,
        scenario=run.scenario,
        seed=run.seed,
        parameters=run.parameters,
        result=run.result_json,
        created_at=run.created_at,
        owner_name=owner_name or viewer.name,
        owner_email=owner_email or viewer.email,
        is_owner=run.owner_id == viewer.id,
    )


@router.get("/runs/{run_id}")
def get_run(run_id: int, user: CurrentUser, db: DbSession) -> RunDetail:
    run = run_rules.get_readable_run(db, user, run_id)
    owner = db.get(User, run.owner_id)
    return _detail(
        run,
        user,
        owner.name if owner else "",
        owner.email if owner else "",
    )


@router.patch("/runs/{run_id}")
def rename_run(run_id: int, body: RunRename, user: CurrentUser, db: DbSession) -> RunDetail:
    run = run_rules.get_owned_run(db, user, run_id)
    run.name = body.name
    db.commit()
    return _detail(run, user)


@router.delete("/runs/{run_id}", status_code=204)
def delete_run(run_id: int, user: CurrentUser, db: DbSession) -> None:
    run = run_rules.get_owned_run(db, user, run_id)
    db.delete(run)
    db.commit()


@router.get("/doctors")
def list_doctors(_user: CurrentUser, db: DbSession) -> list[DoctorBrief]:
    rows = db.scalars(
        select(User)
        .where(User.role == Role.DOCTOR, User.status == UserStatus.ACTIVE)
        .order_by(User.name)
    )
    return [DoctorBrief.model_validate(row) for row in rows]


@router.get("/runs/{run_id}/shares")
def list_shares(run_id: int, user: CurrentUser, db: DbSession) -> list[ShareOut]:
    run = run_rules.get_owned_run(db, user, run_id)
    rows = db.execute(
        select(Share, User.name)
        .join(User, User.id == Share.doctor_id)
        .where(Share.run_id == run.id, Share.revoked_at.is_(None))
    )
    return [
        ShareOut(doctor_id=s.doctor_id, doctor_name=name, created_at=s.created_at)
        for s, name in rows
    ]


@router.post("/runs/{run_id}/shares", status_code=201)
def share_run(run_id: int, body: ShareIn, user: CurrentUser, db: DbSession) -> ShareOut:
    run = run_rules.get_owned_run(db, user, run_id)
    doctor = run_rules.get_verified_doctor(db, body.doctor_id)
    share = db.scalar(select(Share).where(Share.run_id == run.id, Share.doctor_id == doctor.id))
    if share is None:
        share = Share(run_id=run.id, doctor_id=doctor.id)
        db.add(share)
    else:
        share.revoked_at = None
        share.created_at = utcnow()
    db.commit()
    return ShareOut(doctor_id=doctor.id, doctor_name=doctor.name, created_at=share.created_at)


@router.delete("/runs/{run_id}/shares/{doctor_id}", status_code=204)
def revoke_share(run_id: int, doctor_id: int, user: CurrentUser, db: DbSession) -> None:
    run = run_rules.get_owned_run(db, user, run_id)
    share = db.scalar(select(Share).where(Share.run_id == run.id, Share.doctor_id == doctor_id))
    if share is not None and share.revoked_at is None:
        share.revoked_at = utcnow()
        db.commit()


@router.get("/staff/runs")
def staff_runs(_staff: StaffUser, db: DbSession) -> list[StaffRunItem]:
    """Every user's saved results with the owner's account, for Doctors and Admins."""
    rows = db.execute(
        select(SimulationRun, User)
        .join(User, User.id == SimulationRun.owner_id)
        .order_by(SimulationRun.created_at.desc())
        .limit(500)
    )
    items: list[StaffRunItem] = []
    for run, owner in rows:
        imaging = run.result_json.get("imaging")
        found = imaging if isinstance(imaging, dict) else {}
        items.append(
            StaffRunItem(
                run_id=run.id,
                name=run.name,
                scenario=run.scenario,
                created_at=run.created_at,
                owner_id=owner.id,
                owner_name=owner.name,
                owner_email=owner.email,
                kind=str(run.result_json.get("kind", "simulation")),
                cancer_type=found.get("cancer_type"),
                grade=found.get("grade"),
                stage=found.get("stage"),
            )
        )
    return items


@router.get("/shared-with-me")
def shared_with_me(doctor: DoctorUser, db: DbSession) -> list[SharedRunItem]:
    rows = db.execute(
        select(Share, SimulationRun, User.name)
        .join(SimulationRun, SimulationRun.id == Share.run_id)
        .join(User, User.id == SimulationRun.owner_id)
        .where(Share.doctor_id == doctor.id, Share.revoked_at.is_(None))
        .order_by(Share.created_at.desc())
    )
    return [
        SharedRunItem(
            run_id=run.id,
            name=run.name,
            scenario=run.scenario,
            owner_name=name,
            shared_at=share.created_at,
        )
        for share, run, name in rows
    ]


@router.get("/runs/{run_id}/comments")
def list_comments(run_id: int, user: CurrentUser, db: DbSession) -> list[CommentOut]:
    run = run_rules.get_readable_run(db, user, run_id)
    rows = db.execute(
        select(Comment, User.name)
        .join(User, User.id == Comment.author_id)
        .where(Comment.run_id == run.id)
        .order_by(Comment.created_at)
    )
    return [
        CommentOut(id=c.id, author_name=name, body=c.body, created_at=c.created_at)
        for c, name in rows
    ]


@router.post("/runs/{run_id}/comments", status_code=201)
def add_comment(run_id: int, body: CommentIn, doctor: DoctorUser, db: DbSession) -> CommentOut:
    run = run_rules.get_readable_run(db, doctor, run_id)
    if run.owner_id == doctor.id:
        raise ApiError(403, "forbidden", "Comments are written by a Doctor on a shared result")
    comment = Comment(run_id=run.id, author_id=doctor.id, body=body.body)
    db.add(comment)
    record_audit(db, doctor, "run.comment", "run", run.id)
    db.commit()
    return CommentOut(
        id=comment.id, author_name=doctor.name, body=comment.body, created_at=comment.created_at
    )
