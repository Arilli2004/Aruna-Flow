from functools import lru_cache
from typing import Literal
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_prefix="ARUNA_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    env: Literal["development", "test", "production"] = "development"
    database_url: str = "sqlite:///./aruna_flow.db"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
    )
    jwt_secret: str = Field(
        default="local-prototype-dev-secret-change-in-production-32ch",
        min_length=32,
    )
    jwt_issuer: str = "aruna-flow-prototype"
    jwt_audience: str = "aruna-flow-clients"
    jwt_expire_minutes: int = Field(default=60, ge=5, le=1440)
    enable_demo_seed: bool = True
    simulator_interval_seconds: float = Field(default=3.0, ge=0.5, le=60.0)
    stoppage_window_seconds: int = Field(default=90, ge=15, le=600)

    # Local seed-only demo account passwords (loaded from env; never production secrets)
    demo_admin_password: str = "demo-admin-pass"
    demo_operator_password: str = "demo-operator-pass"
    demo_supervisor_password: str = "demo-supervisor-pass"
    demo_reviewer_password: str = "demo-reviewer-pass"

    @field_validator("jwt_secret")
    @classmethod
    def validate_prod_secret(cls, value: str, info) -> str:
        env = info.data.get("env", "development")
        if env == "production" and "local-prototype" in value:
            raise ValueError("ARUNA_JWT_SECRET must be set to a strong secret in production")
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
