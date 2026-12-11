from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from app.api.deps import (
    AuthenticatedActor,
    auth_rate_limiter,
    get_client_ip,
    get_current_actor,
    write_audit_log,
)
from app.config import Settings, get_settings
from app.database import get_db
from app.models.advanced import DevoteeAccount
from app.schemas.advanced import DevoteeLoginRequest, DevoteeRegisterRequest
from app.security.passwords import hash_password, verify_password
from app.security.tokens import create_access_token

router = APIRouter(prefix="/devotees", tags=["Devotee Portal & Accounts"])


def _serialize_devotee(d: DevoteeAccount) -> dict:
    return {
        "id": d.id,
        "name": d.name,
        "age": d.age,
        "mobileNumber": d.mobile_number,
        "preferredLanguage": d.preferred_language,
        "needsAccessibility": d.needs_accessibility,
        "accessibilityNotes": d.accessibility_notes,
        "emergencyContact": d.emergency_contact,
        "createdAt": d.created_at.isoformat(),
    }


@router.post("/register", status_code=201)
def register_devotee(
    payload: DevoteeRegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    ip = get_client_ip(request)
    allowed, retry_after = auth_rate_limiter.check_and_record(f"dev_reg:{ip}")
    if not allowed:
        response.headers["Retry-After"] = str(retry_after)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={"code": "RATE_LIMITED", "message": "Too many registration attempts; retry shortly"},
        )

    clean_mobile = payload.mobileNumber.strip()
    if db.query(DevoteeAccount).filter(DevoteeAccount.mobile_number == clean_mobile).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "MOBILE_ALREADY_REGISTERED", "message": "Account already exists for this mobile number"},
        )

    dev = DevoteeAccount(
        mobile_number=clean_mobile,
        name=payload.name.strip(),
        age=payload.age,
        preferred_language=payload.preferredLanguage,
        needs_accessibility=payload.needsAccessibility or payload.age >= 60,
        accessibility_notes=payload.accessibilityNotes,
        emergency_contact=payload.emergencyContact,
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(dev)
    db.flush()

    token = create_access_token(
        subject=dev.id,
        username=dev.mobile_number,
        role="DEVOTEE",
        display_name=dev.name,
        secret=settings.jwt_secret,
        issuer=settings.jwt_issuer,
        audience=settings.jwt_audience,
        expire_minutes=settings.jwt_expire_minutes,
    )
    write_audit_log(
        db,
        actor_username=dev.id,
        actor_role="DEVOTEE",
        event_type="DEVOTEE_REGISTERED",
        resource_type="DEVOTEE",
        resource_id=dev.id,
        summary="New devotee account registered (minimal PII stored)",
        ip_address=ip,
    )
    db.commit()
    db.refresh(dev)

    return {
        "accessToken": token,
        "tokenType": "Bearer",
        "expiresInMinutes": settings.jwt_expire_minutes,
        "devotee": _serialize_devotee(dev),
    }


@router.post("/login")
def login_devotee(
    payload: DevoteeLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    ip = get_client_ip(request)
    allowed, retry_after = auth_rate_limiter.check_and_record(f"dev_login:{ip}")
    if not allowed:
        response.headers["Retry-After"] = str(retry_after)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={"code": "RATE_LIMITED", "message": "Too many login attempts"},
        )

    dev = db.query(DevoteeAccount).filter(
        DevoteeAccount.mobile_number == payload.mobileNumber.strip(),
        DevoteeAccount.is_active.is_(True),
    ).first()
    if not dev or not verify_password(payload.password, dev.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_CREDENTIALS", "message": "Invalid mobile number or password"},
        )

    token = create_access_token(
        subject=dev.id,
        username=dev.mobile_number,
        role="DEVOTEE",
        display_name=dev.name,
        secret=settings.jwt_secret,
        issuer=settings.jwt_issuer,
        audience=settings.jwt_audience,
        expire_minutes=settings.jwt_expire_minutes,
    )
    return {
        "accessToken": token,
        "tokenType": "Bearer",
        "expiresInMinutes": settings.jwt_expire_minutes,
        "devotee": _serialize_devotee(dev),
    }


@router.get("/me")
def get_devotee_me(
    actor: AuthenticatedActor = Depends(get_current_actor),
    db: Session = Depends(get_db),
):
    if actor.account_type != "DEVOTEE":
        raise HTTPException(status_code=403, detail={"code": "DEVOTEE_ONLY", "message": "Devotee account required"})
    dev = db.query(DevoteeAccount).filter(DevoteeAccount.id == actor.id).first()
    if not dev:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Devotee not found"})
    return {"data": _serialize_devotee(dev)}
