from dataclasses import dataclass
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.config import Settings, get_settings
from app.database import get_db
from app.models.advanced import AuditLog, DevoteeAccount, StaffUser
from app.models.entities import User
from app.security.rate_limiter import SlidingWindowRateLimiter
from app.security.rbac import Permission, has_permission
from app.security.tokens import TokenValidationError, decode_access_token
from app.services.operations_service import record_audit_action

bearer_scheme = HTTPBearer(auto_error=False)

auth_rate_limiter = SlidingWindowRateLimiter(max_requests=25, window_seconds=60)
public_token_rate_limiter = SlidingWindowRateLimiter(max_requests=40, window_seconds=60)


@dataclass(frozen=True, slots=True)
class AuthenticatedActor:
    id: str
    username: str
    display_name: str
    role: str
    account_type: str = "STAFF"  # STAFF or DEVOTEE
    assigned_checkpoint_id: str | None = None


def get_client_ip(request: Request) -> str:
    return request.client.host if request.client else "127.0.0.1"


def write_audit_log(
    db: Session,
    *,
    actor_username: str,
    actor_role: str,
    event_type: str,
    resource_type: str,
    resource_id: str,
    summary: str,
    outcome: str = "SUCCESS",
    ip_address: str = "127.0.0.1",
) -> AuditLog:
    entry = AuditLog(
        actor_username=actor_username,
        actor_role=actor_role,
        event_type=event_type,
        resource_type=resource_type,
        resource_id=resource_id,
        outcome=outcome,
        summary=summary,
        ip_address=ip_address,
    )
    db.add(entry)
    return entry


def get_current_actor(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedActor:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTHORIZED", "message": "Authentication bearer token required"},
        )
    try:
        claims = decode_access_token(
            credentials.credentials,
            secret=settings.jwt_secret,
            issuer=settings.jwt_issuer,
            audience=settings.jwt_audience,
        )
    except TokenValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_TOKEN", "message": str(exc)},
        ) from exc

    sub = claims["sub"]
    role = claims["role"]

    if role == "DEVOTEE":
        devotee = db.query(DevoteeAccount).filter(DevoteeAccount.id == sub, DevoteeAccount.is_active.is_(True)).first()
        if not devotee:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "USER_INACTIVE", "message": "Devotee account is unavailable"},
            )
        return AuthenticatedActor(
            id=devotee.id,
            username=devotee.mobile_number,
            display_name=devotee.name,
            role="DEVOTEE",
            account_type="DEVOTEE",
        )

    staff = db.query(StaffUser).filter(StaffUser.id == sub, StaffUser.is_active.is_(True)).first()
    if staff:
        return AuthenticatedActor(
            id=staff.id,
            username=staff.username,
            display_name=staff.display_name,
            role=staff.role_id,
            account_type="STAFF",
            assigned_checkpoint_id=staff.assigned_checkpoint_id,
        )

    user = db.query(User).filter(User.id == sub, User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "USER_INACTIVE", "message": "User account is unavailable"},
        )

    return AuthenticatedActor(
        id=user.id,
        username=user.username,
        display_name=user.display_name,
        role=user.role,
        account_type="STAFF",
    )


def require_permission(permission: Permission):
    def _dependency(
        request: Request,
        actor: AuthenticatedActor = Depends(get_current_actor),
        db: Session = Depends(get_db),
    ) -> AuthenticatedActor:
        if not has_permission(actor.role, permission):
            ip = get_client_ip(request)
            record_audit_action(
                db,
                actor_id=actor.username,
                actor_role=actor.role,
                action_type="ACCESS_DENIED",
                target_type="PERMISSION",
                target_id=permission.value,
                summary=f"Role {actor.role} denied permission {permission.value}",
                ip_address=ip,
            )
            write_audit_log(
                db,
                actor_username=actor.username,
                actor_role=actor.role,
                event_type="ACCESS_DENIED",
                resource_type="PERMISSION",
                resource_id=permission.value,
                outcome="DENIED",
                summary=f"Role {actor.role} denied permission {permission.value}",
                ip_address=ip,
            )
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "FORBIDDEN",
                    "message": f"Role {actor.role} does not hold permission '{permission.value}'",
                },
            )
        return actor

    return _dependency
