from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class DevoteeRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    age: int = Field(ge=1, le=120)
    mobileNumber: str = Field(min_length=8, max_length=20)
    password: str = Field(min_length=6, max_length=128)
    preferredLanguage: Literal["en", "ta"] = "en"
    needsAccessibility: bool = False
    accessibilityNotes: str | None = Field(default=None, max_length=255)
    emergencyContact: str | None = Field(default=None, max_length=32)


class DevoteeLoginRequest(BaseModel):
    mobileNumber: str = Field(min_length=8, max_length=20)
    password: str = Field(min_length=6, max_length=128)


class GroupMemberInput(BaseModel):
    memberName: str = Field(min_length=1, max_length=120)
    age: int = Field(ge=0, le=120)
    needsAccessibility: bool = False
    guardianName: str | None = Field(default=None, max_length=120)


class BookingCreateRequest(BaseModel):
    slotDate: str | None = None  # YYYY-MM-DD, defaults to today UTC
    categoryId: Literal["GENERAL", "SPECIAL_50"] = "GENERAL"
    groupType: Literal["INDIVIDUAL", "FAMILY", "GROUP"] = "INDIVIDUAL"
    partySize: int = Field(ge=1, le=20, default=1)
    preferredLanguage: Literal["en", "ta"] = "en"
    isGirivalam: bool = False
    girivalamStartTime: datetime | None = None
    girivalamEstDurationMin: int | None = Field(default=240, ge=60, le=720)
    girivalamExpectedCompletion: datetime | None = None
    restDurationMin: int = Field(default=60, ge=0, le=240)
    accessibilityAssistance: bool = False
    accessibilityDetails: str | None = Field(default=None, max_length=255)
    paymentDemoReference: str | None = Field(default=None, max_length=64)
    members: list[GroupMemberInput] = Field(default_factory=list)
    issueIndividualMemberQrs: bool = False


class ScheduleAllocateRequest(BaseModel):
    bookingId: str


class CategoryConfigUpdate(BaseModel):
    dailyDemoQuotaPct: float = Field(ge=5.0, le=95.0)
    separateLaneEnabled: bool
    isActive: bool


class TempleScheduleSettingsUpdate(BaseModel):
    templeOpenHm: str = Field(pattern=r"^\d{2}:\d{2}$")
    templeCloseHm: str = Field(pattern=r"^\d{2}:\d{2}$")
    slotDurationMinutes: int = Field(ge=30, le=120)
    defaultSlotCapacity: int = Field(ge=20, le=2000)
    safetyBufferPct: float = Field(ge=5.0, le=40.0)
    admissionBatchSize: int = Field(ge=5, le=200)
    seniorCitizenMinAge: int = Field(ge=55, le=80)


class RitualScheduleCreate(BaseModel):
    name: str = Field(min_length=3, max_length=120)
    nameTa: str = Field(min_length=2, max_length=160)
    startTimeHm: str = Field(pattern=r"^\d{2}:\d{2}$")
    endTimeHm: str = Field(pattern=r"^\d{2}:\d{2}$")
    affectsDarshanAdmission: bool = True
    notes: str = Field(default="Configured ritual pause", max_length=255)


class GirivalamStartRequest(BaseModel):
    bookingRef: str | None = None
    qrPayload: str | None = None
    checkpointId: str = "G1"
    notes: str | None = Field(default=None, max_length=255)


class GirivalamCheckpointScanRequest(BaseModel):
    bookingRef: str | None = None
    qrPayload: str | None = None
    checkpointId: Literal["G1", "G2", "G3", "G4", "G5"]
    syncSource: Literal["ONLINE", "OFFLINE_SYNC", "MANUAL_ASSIST"] = "ONLINE"
    clientScanId: str | None = Field(default=None, max_length=64)
    scannedAt: datetime | None = None
    notes: str | None = Field(default=None, max_length=255)


class OfflineSyncBatchRequest(BaseModel):
    checkpointId: Literal["G1", "G2", "G3", "G4", "G5"]
    scans: list[GirivalamCheckpointScanRequest]


class QRVerifyRequest(BaseModel):
    qrPayload: str | None = None
    bookingRef: str | None = None
    checkEarlyArrival: bool = True


class AdmissionApproveRequest(BaseModel):
    bookingRef: str | None = None
    qrPayload: str | None = None
    gateZoneId: Literal["Z1", "Z2", "Z3", "Z4"] = "Z1"
    assistedAdmission: bool = False
    override: bool = False
    reason: str = Field(min_length=3, max_length=255)


class StaffCreateRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    displayName: str = Field(min_length=2, max_length=120)
    roleId: str
    assignedCheckpointId: str | None = None
    password: str = Field(min_length=6, max_length=128)


class StaffUpdateRequest(BaseModel):
    roleId: str | None = None
    assignedCheckpointId: str | None = None
    isActive: bool | None = None
