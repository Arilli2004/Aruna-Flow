from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.api.deps import AuthenticatedActor, auth_rate_limiter, get_client_ip, get_current_actor
from app.config import Settings, get_settings
from app.database import get_db
from app.models.entities import User
from app.schemas.contracts import AuthResponse, LoginRequest, UserProfile
from app.security.passwords import verify_password
from app.security.rbac import ROLE_PERMISSIONS, Role
from app.security.tokens import create_access_token
from app.services.operations_service import record_audit_action

router = APIRouter(prefix="/auth", tags=["Authentication & RBAC"])


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    ip = get_client_ip(request)
    allowed, retry_after = auth_rate_limiter.check_and_record(f"login:{ip}")
    if not allowed:
        response.headers["Retry-After"] = str(retry_after)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={"code": "RATE_LIMITED", "message": "Too many login attempts; retry shortly"},
        )

    user = db.query(User).filter(User.username == payload.username, User.is_active.is_(True)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        record_audit_action(
            db,
            actor_id=payload.username,
            actor_role="ANONYMOUS",
            action_type="LOGIN_FAILED",
            target_type="AUTH",
            target_id=payload.username,
            summary="Failed authentication attempt",
            ip_address=ip,
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_CREDENTIALS", "message": "Invalid username or password"},
        )

    token = create_access_token(
        subject=user.id,
        username=user.username,
        role=user.role,
        display_name=user.display_name,
        secret=settings.jwt_secret,
        issuer=settings.jwt_issuer,
        audience=settings.jwt_audience,
        expire_minutes=settings.jwt_expire_minutes,
    )
    record_audit_action(
        db,
        actor_id=user.username,
        actor_role=user.role,
        action_type="LOGIN_SUCCESS",
        target_type="AUTH",
        target_id=user.id,
        summary="Authenticated control-room session started",
        ip_address=ip,
    )
    db.commit()

    return AuthResponse(
        accessToken=token,
        expiresInMinutes=settings.jwt_expire_minutes,
        user=UserProfile(
            id=user.id,
            username=user.username,
            displayName=user.display_name,
            role=user.role,
        ),
    )


@router.post("/demo-reviewer", response_model=AuthResponse)
def enter_read_only_demo_mode(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Issue a strictly read-only Government Reviewer demo session when demo mode is enabled."""
    if not settings.enable_demo_seed or settings.env == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "DEMO_DISABLED", "message": "Demo reviewer shortcut disabled in production"},
        )
    reviewer = db.query(User).filter(User.username == "reviewer_demo", User.is_active.is_(True)).first()
    if not reviewer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "DEMO_USER_MISSING", "message": "Seeded reviewer account not found"},
        )
    token = create_access_token(
        subject=reviewer.id,
        username=reviewer.username,
        role=reviewer.role,
        display_name=reviewer.display_name,
        secret=settings.jwt_secret,
        issuer=settings.jwt_issuer,
        audience=settings.jwt_audience,
        expire_minutes=settings.jwt_expire_minutes,
    )
    record_audit_action(
        db,
        actor_id=reviewer.username,
        actor_role=reviewer.role,
        action_type="DEMO_REVIEW_STARTED",
        target_type="AUTH",
        target_id=reviewer.id,
        summary="Read-only Government Reviewer Demonstration Mode activated",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return AuthResponse(
        accessToken=token,
        expiresInMinutes=settings.jwt_expire_minutes,
        user=UserProfile(
            id=reviewer.id,
            username=reviewer.username,
            displayName=reviewer.display_name,
            role=reviewer.role,
        ),
    )


@router.get("/me")
def get_me(actor: AuthenticatedActor = Depends(get_current_actor)):
    perms = sorted(p.value for p in ROLE_PERMISSIONS.get(Role(actor.role), frozenset()))
    return {
        "data": {
            "id": actor.id,
            "username": actor.username,
            "displayName": actor.display_name,
            "role": actor.role,
            "permissions": perms,
        }
    }
