from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = f"sqlite:///{(BASE_DIR / 'carebridge.db').as_posix()}"

    jwt_secret: str = "dev-only-change-in-env"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 10080
    encryption_key: str = "dev-only-change-encryption-key"

    stt_provider: str = "gemini"  # gemini | wispr
    wispr_api_key: str = ""
    wispr_base_url: str = "https://platform-api.wisprflow.ai"
    wispr_token_duration_secs: int = 900

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_tts_model: str = "gemini-2.5-flash-preview-tts"

    tts_provider: str = "gemini"  # gemini | google_cloud
    google_tts_api_key: str = ""

    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_phone_number: str = ""
    twilio_whatsapp_number: str = ""

    clinic_helpline: str = "+91-80-4120-8800"
    emergency_number: str = "112"
    frontend_origin: str = "http://localhost:5173"

    @property
    def upload_dir(self) -> Path:
        path = BASE_DIR / "encrypted_uploads"
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def seed_assets_dir(self) -> Path:
        path = BASE_DIR / "seed_assets"
        path.mkdir(parents=True, exist_ok=True)
        return path


settings = Settings()
