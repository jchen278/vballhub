from datetime import date
from enum import Enum

from pydantic import BaseModel, Field, field_validator


class EventType(str, Enum):
    tournament = "tournament"
    league = "league"
    drop_in = "drop_in"


class Surface(str, Enum):
    indoor = "indoor"
    beach = "beach"
    grass = "grass"


class TeamSize(str, Enum):
    sixes = "sixes"
    fours = "fours"
    twos = "twos"
    other = "other"


class Format(str, Enum):
    coed = "coed"
    mens = "mens"
    womens = "womens"
    reverse_coed = "reverse_coed"
    other = "other"


class PriceUnit(str, Enum):
    per_team = "per_team"
    per_player = "per_player"


class PosterDivision(BaseModel):
    display_label: str = Field(min_length=1, max_length=80)
    skill_score: int
    team_size: TeamSize | None = None
    format: Format | None = None
    price: float | None = None
    price_unit: PriceUnit | None = None

    @field_validator("display_label")
    @classmethod
    def normalize_label(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("display_label must not be blank")
        return trimmed

    @field_validator("skill_score")
    @classmethod
    def clamp_skill_score(cls, value: int) -> int:
        return max(0, min(100, value))

    @field_validator("price")
    @classmethod
    def drop_negative_price(cls, value: float | None) -> float | None:
        if value is None:
            return None
        return value if value >= 0 else None


class PosterEvent(BaseModel):
    title: str | None = None
    description: str | None = None
    organizer_name: str | None = None
    event_type: EventType | None = None
    surface: Surface | None = None
    start_date: str | None = None
    end_date: str | None = None
    start_time: str | None = None
    end_time: str | None = None
    day_of_week: str | None = None
    registration_url: str | None = None
    registration_opens_at: str | None = None
    registration_deadline: str | None = None
    venue_name: str | None = None
    divisions: list[PosterDivision] = Field(default_factory=list)

    @field_validator(
        "start_date",
        "end_date",
        "registration_opens_at",
        "registration_deadline",
    )
    @classmethod
    def normalize_iso_date(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed:
            return None
        try:
            return date.fromisoformat(trimmed).isoformat()
        except ValueError:
            return None

    @field_validator(
        "title",
        "description",
        "organizer_name",
        "start_time",
        "end_time",
        "day_of_week",
        "registration_url",
        "venue_name",
    )
    @classmethod
    def blank_to_none(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        return trimmed or None


class PosterExtraction(BaseModel):
    events: list[PosterEvent] = Field(default_factory=list)
