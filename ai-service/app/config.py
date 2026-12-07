"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for the Café Diouan AI service."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    env: str = "development"
    port: int = 8000
    database_url: str = (
        "postgresql+psycopg://diouan_ai:diouan_ai_dev_password@localhost:5432/cafe_diouan"
    )
    internal_api_key: str = Field(
        default="change-me-internal-ai-key",
        validation_alias=AliasChoices("INTERNAL_API_KEY", "AI_INTERNAL_KEY"),
    )
    model_dir: str = "models_store"
    timezone: str = "Africa/Casablanca"


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
