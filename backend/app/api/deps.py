from dataclasses import dataclass
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.config import Settings, get_settings
from app.database import get_db
from app.models.entities import User
from app.security.rate_limiter import SlidingWindowRateLimiter
from app.security.rbac import Permission, has_permission
from app.security.tokens import TokenValidationError, decode_access_token
from app.services.operations_service import record_audit_action

bearer_scheme = HTTPBearer(auto_error=False)

auth_rate_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60)
public_token_rate_limiter = SlidingWindowRateLimiter(max_requests=30, window_seconds=60)


@dataclass(frozen=True, slots=True)
class AuthenticatedActor:
    id: str
    username: str
    display_name: str
    role: str


def get_client_ip(request: Request) -> str:
    return request.client.host if request.client else "127.0.0.1"


def get_current_actor(
    request: Request,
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

    user = db.query(User).filter(User.id == claims["sub"], User.is_active.is_(True)).first()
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
    )


def require_permission(permission: Permission):
    def _dependency(
        request: Request,
        actor: AuthenticatedActor = Depends(get_current_actor),
        db: Session = Depends(get_db),
    ) -> AuthenticatedActor:
        if not has_permission(actor.role, permission):
            record_audit_action(
                db,
                actor_id=actor.username,
                actor_role=actor.role,
                action_type="ACCESS_DENIED",
                target_type="PERMISSION",
                target_id=permission.value,
                summary=f"Role {actor.role} denied permission {permission.value}",
                ip_address=get_client_ip(request),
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
