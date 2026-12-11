from enum import StrEnum


class Role(StrEnum):
    # Existing / legacy aliases preserved for Phase B backward compatibility
    ADMIN = "ADMIN"
    SUPERVISOR = "SUPERVISOR"
    OPERATOR = "OPERATOR"
    GOV_REVIEWER = "GOV_REVIEWER"
    DEVOTEE = "DEVOTEE"

    # Part 1B: 8 Dedicated Temple & Authority Staff Roles
    TEMPLE_ADMIN = "TEMPLE_ADMIN"
    REGISTRATION_CLERK = "REGISTRATION_CLERK"
    GATE_VERIFIER = "GATE_VERIFIER"
    GIRIVALAM_OFFICER = "GIRIVALAM_OFFICER"
    QUEUE_SUPERVISOR = "QUEUE_SUPERVISOR"
    POLICE_SAFETY_OFFICER = "POLICE_SAFETY_OFFICER"
    EMERGENCY_SUPERVISOR = "EMERGENCY_SUPERVISOR"


class Permission(StrEnum):
    DASHBOARD_READ = "dashboard:read"
    ZONES_CONFIGURE = "zones:configure"
    ADMISSION_DECIDE = "admission:decide"
    INCIDENTS_CREATE = "incidents:create"
    INCIDENTS_MANAGE = "incidents:manage"
    RITUAL_TOGGLE = "ritual:toggle"
    TELEMETRY_MANUAL = "telemetry:manual"
    TOKENS_MANAGE = "tokens:manage"
    AUDIT_READ = "audit:read"
    SYSTEM_HEALTH_MANAGE = "system_health:manage"

    # Advanced Phase Permissions
    STAFF_MANAGE = "staff:manage"
    SCHEDULE_CONFIGURE = "schedule:configure"
    BOOKINGS_ASSIST_REGISTER = "bookings:assist_register"
    GIRIVALAM_SCAN = "girivalam:scan"
    QR_VERIFY = "qr:verify"
    ADMISSION_OVERRIDE = "admission:override"
    DEVOTEE_PII_READ = "devotee_pii:read"
    ACCESSIBILITY_ASSIST = "accessibility:assist"


_FULL_ADMIN_PERMS = frozenset(Permission)

ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.ADMIN: _FULL_ADMIN_PERMS,
    Role.TEMPLE_ADMIN: _FULL_ADMIN_PERMS,
    Role.SUPERVISOR: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.ZONES_CONFIGURE,
            Permission.ADMISSION_DECIDE,
            Permission.INCIDENTS_CREATE,
            Permission.INCIDENTS_MANAGE,
            Permission.RITUAL_TOGGLE,
            Permission.TELEMETRY_MANUAL,
            Permission.TOKENS_MANAGE,
            Permission.AUDIT_READ,
            Permission.SYSTEM_HEALTH_MANAGE,
            Permission.SCHEDULE_CONFIGURE,
            Permission.QR_VERIFY,
            Permission.ADMISSION_OVERRIDE,
            Permission.ACCESSIBILITY_ASSIST,
        }
    ),
    Role.QUEUE_SUPERVISOR: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.ZONES_CONFIGURE,
            Permission.ADMISSION_DECIDE,
            Permission.INCIDENTS_CREATE,
            Permission.INCIDENTS_MANAGE,
            Permission.RITUAL_TOGGLE,
            Permission.TELEMETRY_MANUAL,
            Permission.AUDIT_READ,
            Permission.SCHEDULE_CONFIGURE,
            Permission.ACCESSIBILITY_ASSIST,
        }
    ),
    Role.OPERATOR: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.ADMISSION_DECIDE,
            Permission.INCIDENTS_CREATE,
            Permission.INCIDENTS_MANAGE,
            Permission.RITUAL_TOGGLE,
            Permission.TELEMETRY_MANUAL,
            Permission.TOKENS_MANAGE,
            Permission.QR_VERIFY,
            Permission.ACCESSIBILITY_ASSIST,
        }
    ),
    Role.REGISTRATION_CLERK: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.BOOKINGS_ASSIST_REGISTER,
            Permission.DEVOTEE_PII_READ,
            Permission.ACCESSIBILITY_ASSIST,
            Permission.TOKENS_MANAGE,
        }
    ),
    Role.GATE_VERIFIER: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.QR_VERIFY,
            Permission.TOKENS_MANAGE,
            Permission.ACCESSIBILITY_ASSIST,
            Permission.INCIDENTS_CREATE,
        }
    ),
    Role.GIRIVALAM_OFFICER: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.GIRIVALAM_SCAN,
            Permission.INCIDENTS_CREATE,
        }
    ),
    # Police & Emergency receive safety/crowd visibility WITHOUT devotee financial/personal contact PII or capacity editing
    Role.POLICE_SAFETY_OFFICER: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.INCIDENTS_CREATE,
            Permission.INCIDENTS_MANAGE,
            Permission.ADMISSION_DECIDE,
            Permission.ACCESSIBILITY_ASSIST,
        }
    ),
    Role.EMERGENCY_SUPERVISOR: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.INCIDENTS_CREATE,
            Permission.INCIDENTS_MANAGE,
            Permission.ADMISSION_DECIDE,
            Permission.ADMISSION_OVERRIDE,
            Permission.RITUAL_TOGGLE,
            Permission.ACCESSIBILITY_ASSIST,
        }
    ),
    Role.GOV_REVIEWER: frozenset(
        {
            Permission.DASHBOARD_READ,
            Permission.AUDIT_READ,
        }
    ),
    Role.DEVOTEE: frozenset(),
}


def has_permission(role_name: str, permission: Permission) -> bool:
    try:
        role = Role(role_name)
    except ValueError:
        return False
    return permission in ROLE_PERMISSIONS.get(role, frozenset())
