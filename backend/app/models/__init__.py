"""Import every model so metadata is complete for migrations and table creation."""

from app.models.content import ContentItem
from app.models.enums import (
    Language,
    PublishStatus,
    RequestStatus,
    ReviewStatus,
    Role,
    UserStatus,
)
from app.models.logs import AuditLog, SecurityLog, SiteSetting
from app.models.runs import Comment, Share, SimulationRun
from app.models.user import DoctorRequest, SessionRecord, User

__all__ = [
    "AuditLog",
    "Comment",
    "ContentItem",
    "DoctorRequest",
    "Language",
    "PublishStatus",
    "RequestStatus",
    "ReviewStatus",
    "Role",
    "SecurityLog",
    "SessionRecord",
    "Share",
    "SimulationRun",
    "SiteSetting",
    "User",
    "UserStatus",
]
