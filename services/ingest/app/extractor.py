import logging
import os

from google import genai
from google.genai import types
from pydantic import ValidationError

from .schemas import PosterExtraction

DEFAULT_MODEL = "gemini-3.5-flash-lite"

logger = logging.getLogger(__name__)

PROMPT = """You extract recreational volleyball event details from uploaded poster images and optional organizer caption text.
This directory covers Vancouver, BC and uses the America/Vancouver timezone.

Rules:
- Read all uploaded images and the caption together. Use only details that are visible or clearly stated.
- Leave a field null when the detail is not present. Never guess dates, prices, times, venues, or URLs.
- Keep every division display_label exactly as written on the poster.
- Return divisions in the order shown on the poster, from strongest tier to weakest tier.
- Set each division skill_score from 0 to 100 from its tier and its position in the poster division list.
  Open and AAA are near 90 to 100. AA is near 82. A is near 72. B is near 55. Intermediate is near 45. Recreational is near 25.
- event_type is tournament, league, or drop_in. surface is indoor, beach, or grass.
- Dates use ISO YYYY-MM-DD. Times use 24-hour HH:MM.
- For multi-week leagues set start_date, end_date, and day_of_week such as "Tuesdays".
- venue_name is the venue text from the poster. Never invent a venue.
- price is per division and may be null. price_unit is per_team or per_player when stated.
- end_time, price, registration_opens_at, and registration_deadline stay null when the poster does not state them.
"""


class ExtractionError(RuntimeError):
    pass


class MissingApiKeyError(ExtractionError):
    pass


def build_contents(images: list[tuple[bytes, str]], caption: str | None) -> list[types.Part]:
    parts = [types.Part.from_bytes(data=data, mime_type=mime_type) for data, mime_type in images]
    prompt = PROMPT
    if caption:
        prompt = f"{PROMPT}\nOrganizer caption:\n{caption}"
    parts.append(types.Part.from_text(text=prompt))
    return parts


def extract_poster(
    images: list[tuple[bytes, str]],
    caption: str | None = None,
    *,
    client: genai.Client | None = None,
    model: str | None = None,
) -> PosterExtraction:
    if client is None:
        api_key = (os.getenv("GEMINI_API_KEY") or "").strip()
        if not api_key:
            raise MissingApiKeyError("GEMINI_API_KEY is not configured")
        client = genai.Client(api_key=api_key)

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=PosterExtraction,
        temperature=0.1,
    )

    try:
        response = client.models.generate_content(
            model=model or os.getenv("GEMINI_MODEL", DEFAULT_MODEL),
            contents=build_contents(images, caption),
            config=config,
        )
    except Exception as exc:
        logger.exception("Gemini request failed")
        raise ExtractionError("Gemini request failed") from exc

    parsed = getattr(response, "parsed", None)
    if isinstance(parsed, PosterExtraction):
        return parsed

    text = getattr(response, "text", None)
    if not text:
        logger.error("Gemini returned an empty response")
        raise ExtractionError("Gemini returned an empty response")

    try:
        return PosterExtraction.model_validate_json(text)
    except ValidationError as exc:
        logger.exception("Gemini returned an invalid payload")
        raise ExtractionError("Gemini returned an invalid payload") from exc
