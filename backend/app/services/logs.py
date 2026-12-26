"""Audit and security log writers."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import AuditLog, SecurityLog, User


def record_audit(
    db: Session,
    actor: User | None,
    action: str,
    target_type: str = "",
    target_id: int | str = "",
    detail: str = "",
    result: str = "success",
) -> None:
    """Add an audit row to the caller's transaction (it commits with the change itself)."""
    db.add(
        AuditLog(
            actor_id=actor.id if actor else None,
            actor_email=actor.email if actor else "",
            action=action,
            target_type=target_type,
            target_id=str(target_id),
            detail=detail[:1000],
            result=result,
        )
    )


def record_security(
    db: Session,
    event: str,
    *,
    user_id: int | None = None,
    email: str = "",
    ip: str = "",
    path: str = "",
    detail: str = "",
) -> None:
    """Write and commit a security event immediately so it survives a rolled-back request."""
    db.add(
        SecurityLog(
            event=event,
            user_id=user_id,
            email_attempted=email[:254],
            ip=ip[:64],
            path=path[:200],
            detail=detail[:500],
        )
    )
    db.commit()
