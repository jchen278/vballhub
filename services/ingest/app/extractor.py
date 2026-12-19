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
Return JSON with an "events" list. A single poster often advertises several events.

Rules for events:
- Read every uploaded image and the caption completely. Extract EVERY event shown on the poster.
- A poster may list several drop-in sessions at different venues, dates, or times. Return one event per venue, date, and time combination. Never merge sessions from different venues or dates into one event.
- A poster may list several tournaments or leagues. Return each one as a separate event.
- If the same event has several divisions or tiers, return it as one event with one entry in "divisions" for each tier.
- Leave a field null when the detail is not present. Never guess dates, prices, times, venues, or URLs.
- event_type is tournament, league, or drop_in. surface is indoor, beach, or grass.
- Dates use ISO YYYY-MM-DD. Times use 24-hour HH:MM.
- For multi-week leagues set start_date, end_date, and day_of_week such as "Tuesdays". Do not create one event per week.
- venue_name is the venue text from the poster. Never invent a venue.
- end_time, registration_opens_at, and registration_deadline stay null when the poster does not state them.

Rules for divisions:
- List EVERY division, tier, or category shown for the event. Never stop after the first one and never merge tiers.
- If the poster states a count of tiers (for example "3 tiers"), the divisions list must contain that many entries when the names are legible.
- Keep every display_label exactly as written on the poster, including custom or non-standard names.
- Set each skill_score from 0 to 100 from its tier and its position in the poster division list.
  Open and AAA are near 90 to 100. AA is near 82. A is near 72. B is near 55. Intermediate is near 45. Recreational is near 25.
- price is per division and may be null. price_unit is per_team or per_player when stated.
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
        max_output_tokens=8192,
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
