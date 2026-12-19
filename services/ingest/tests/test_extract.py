from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app import main
from app.extractor import ExtractionError, MissingApiKeyError, build_contents, extract_poster
from app.schemas import PosterDivision, PosterEvent, PosterExtraction

PNG_BYTES = b"\x89PNG\r\n\x1a\nfake"


def make_extraction() -> PosterExtraction:
    return PosterExtraction(
        events=[
            PosterEvent(
                title="Summer Coed Classic",
                organizer_name="Vancouver Volleyball Club",
                event_type="tournament",
                surface="beach",
                start_date="2026-07-18",
                end_date="2026-07-18",
                start_time="09:00",
                end_time=None,
                venue_name="Kitsilano Beach",
                registration_deadline="2026-07-10",
                divisions=[
                    PosterDivision(
                        display_label="Co-Ed AA",
                        skill_score=82,
                        team_size="sixes",
                        format="coed",
                        price=240,
                        price_unit="per_team",
                    ),
                    PosterDivision(display_label="Co-Ed B", skill_score=55),
                ],
            )
        ]
    )


def test_extract_poster_uses_injected_client(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    client = MagicMock()
    client.models.generate_content.return_value = SimpleNamespace(
        parsed=make_extraction(),
        text=None,
    )

    result = extract_poster([(PNG_BYTES, "image/png")], "Saturday only", client=client)

    event = result.events[0]
    assert event.title == "Summer Coed Classic"
    assert event.end_time is None
    assert event.divisions[0].price == 240
    call = client.models.generate_content.call_args.kwargs
    assert call["contents"][0].inline_data.mime_type == "image/png"
    assert call["config"].response_schema is PosterExtraction
    assert call["config"].response_mime_type == "application/json"


def test_extract_poster_parses_json_text_fallback():
    client = MagicMock()
    raw = (
        '{"events":[{"title":"Drop-In Night","end_time":null,'
        '"divisions":[{"display_label":"Open","skill_score":120}]}]}'
    )
    client.models.generate_content.return_value = SimpleNamespace(parsed=None, text=raw)

    result = extract_poster([(PNG_BYTES, "image/jpeg")], client=client)

    assert result.events[0].title == "Drop-In Night"
    assert result.events[0].divisions[0].skill_score == 100


def test_extraction_supports_multiple_events_and_venues():
    parsed = PosterExtraction.model_validate(
        {
            "events": [
                {
                    "title": "Monday Drop-In",
                    "event_type": "drop_in",
                    "surface": "indoor",
                    "start_date": "2026-09-07",
                    "start_time": "18:00",
                    "end_time": "20:00",
                    "venue_name": "UBC SRC",
                    "divisions": [{"display_label": "All levels", "skill_score": 50}],
                },
                {
                    "title": "Wednesday Drop-In",
                    "event_type": "drop_in",
                    "surface": "indoor",
                    "start_date": "2026-09-09",
                    "start_time": "19:00",
                    "end_time": "21:00",
                    "venue_name": "Bonsor",
                    "divisions": [{"display_label": "All levels", "skill_score": 50}],
                },
            ]
        }
    )
    assert len(parsed.events) == 2
    assert parsed.events[0].venue_name == "UBC SRC"
    assert parsed.events[1].venue_name == "Bonsor"


def test_extract_poster_requires_api_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with pytest.raises(MissingApiKeyError):
        extract_poster([(PNG_BYTES, "image/png")])


def test_build_contents_skips_empty_caption():
    parts = build_contents([(PNG_BYTES, "image/png")], None)
    assert len(parts) == 2
    parts_with_caption = build_contents([(PNG_BYTES, "image/png")], "Sign up now")
    assert "Sign up now" in parts_with_caption[-1].text


def test_schema_drops_invalid_dates_and_negative_price():
    parsed = PosterEvent.model_validate(
        {
            "start_date": "not-a-date",
            "end_date": "2026-08-01",
            "registration_deadline": "",
            "divisions": [{"display_label": "  A  ", "skill_score": -5, "price": -10}],
        }
    )
    assert parsed.start_date is None
    assert parsed.end_date == "2026-08-01"
    assert parsed.registration_deadline is None
    assert parsed.divisions[0].display_label == "A"
    assert parsed.divisions[0].skill_score == 0
    assert parsed.divisions[0].price is None


def test_endpoint_returns_validated_json(monkeypatch):
    captured = {}

    def fake_extract(images, caption=None):
        captured["images"] = images
        captured["caption"] = caption
        return make_extraction()

    monkeypatch.setattr(main, "extract_poster", fake_extract)
    client = TestClient(main.app)

    response = client.post(
        "/extract/poster",
        files=[("images", ("poster.png", PNG_BYTES, "image/png"))],
        data={"caption": "  Saturday beach 6s  "},
    )

    assert response.status_code == 200
    body = response.json()
    event = body["events"][0]
    assert event["divisions"][0]["display_label"] == "Co-Ed AA"
    assert event["divisions"][0]["skill_score"] == 82
    assert event["divisions"][0]["price"] == 240
    assert event["end_time"] is None
    assert event["registration_deadline"] == "2026-07-10"
    assert captured["caption"] == "Saturday beach 6s"
    assert captured["images"][0][1] == "image/png"


def test_endpoint_rejects_unsupported_image_type():
    client = TestClient(main.app)
    response = client.post(
        "/extract/poster",
        files=[("images", ("poster.pdf", b"%PDF-1.4", "application/pdf"))],
    )
    assert response.status_code == 415


def test_endpoint_rejects_oversized_caption(monkeypatch):
    monkeypatch.setattr(main, "extract_poster", lambda images, caption=None: make_extraction())
    client = TestClient(main.app)
    response = client.post(
        "/extract/poster",
        files=[("images", ("poster.png", PNG_BYTES, "image/png"))],
        data={"caption": "x" * (main.MAX_CAPTION_LENGTH + 1)},
    )
    assert response.status_code == 422


def test_endpoint_maps_missing_api_key_to_503(monkeypatch):
    def fake_extract(images, caption=None):
        raise MissingApiKeyError("missing")

    monkeypatch.setattr(main, "extract_poster", fake_extract)
    client = TestClient(main.app)
    response = client.post(
        "/extract/poster",
        files=[("images", ("poster.png", PNG_BYTES, "image/png"))],
    )
    assert response.status_code == 503


def test_endpoint_maps_gemini_failure_to_502(monkeypatch):
    def fake_extract(images, caption=None):
        raise ExtractionError("boom")

    monkeypatch.setattr(main, "extract_poster", fake_extract)
    client = TestClient(main.app)
    response = client.post(
        "/extract/poster",
        files=[("images", ("poster.png", PNG_BYTES, "image/png"))],
    )
    assert response.status_code == 502
