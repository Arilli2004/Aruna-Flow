from enum import StrEnum


class Role(StrEnum):
    ADMIN = "ADMIN"
    SUPERVISOR = "SUPERVISOR"
    OPERATOR = "OPERATOR"
    GOV_REVIEWER = "GOV_REVIEWER"
    DEVOTEE = "DEVOTEE"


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


ROLE_PERMISSIONS: dict[Role, frozenset[Permission]] = {
    Role.ADMIN: frozenset(Permission),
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
        }
    ),
    # Government Reviewer is strictly read-only for operational mutations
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
