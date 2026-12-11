"""Brand configuration loaded from brands.yaml."""

from __future__ import annotations

from pathlib import Path
from typing import Literal

import yaml
from pydantic import BaseModel, Field, model_validator

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONFIG = ROOT / "brands.yaml"
DEFAULT_DB = ROOT / "data" / "mentions.db"
DEFAULT_DIGEST_DIR = ROOT / "digests"


class Market(BaseModel):
    country: str = "SG"
    city: str = "Singapore"
    timezone: str = "Asia/Singapore"


class Brand(BaseModel):
    id: str
    name: str
    type: Literal["food", "cinema", "yacht"]
    about: str
    search_terms: list[str] = Field(min_length=1)
    exclude: list[str] = []
    handles: dict[str, str] = {}
    enabled: bool = True


class Config(BaseModel):
    market: Market = Market()
    themes: dict[str, list[str]]
    brands: list[Brand]

    @model_validator(mode="after")
    def _check(self) -> "Config":
        ids = [b.id for b in self.brands]
        if len(ids) != len(set(ids)):
            raise ValueError("brand ids must be unique")
        for brand in self.brands:
            if brand.type not in self.themes:
                raise ValueError(f"no theme list for brand type {brand.type!r}")
        return self

    def themes_for(self, brand: Brand) -> list[str]:
        return self.themes[brand.type]

    def select(self, brand_id: str | None = None) -> list[Brand]:
        """Enabled brands, or one named brand (enabled or not)."""
        if brand_id is None:
            return [b for b in self.brands if b.enabled]
        for brand in self.brands:
            if brand.id == brand_id:
                return [brand]
        raise KeyError(f"unknown brand {brand_id!r}; known: {[b.id for b in self.brands]}")


def load_config(path: Path | str = DEFAULT_CONFIG) -> Config:
    with open(path, encoding="utf-8") as fh:
        return Config.model_validate(yaml.safe_load(fh))
