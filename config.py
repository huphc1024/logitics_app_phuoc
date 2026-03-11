from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    app_name: str = "Logistics Inventory Management"
    app_version: str = "1.0.0"
    debug: bool = True
    database_url: str = "sqlite:///./logistics.db"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
