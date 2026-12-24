import os

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from .extractor import ExtractionError, MissingApiKeyError, extract_poster
from .schemas import PosterExtraction

load_dotenv()

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGES = 5
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_CAPTION_LENGTH = 2000

DEFAULT_ALLOWED_ORIGINS = "http://localhost:3000"


def get_allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", DEFAULT_ALLOWED_ORIGINS)
    origins = [origin.strip().rstrip("/") for origin in raw.split(",")]
    filtered = [origin for origin in origins if origin]
    return filtered or [DEFAULT_ALLOWED_ORIGINS]


app = FastAPI(title="vballHub Ingest Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "vballhub-ingest"}


@app.post("/extract/poster", response_model=PosterExtraction)
async def extract_poster_endpoint(
    images: list[UploadFile] = File(...),
    caption: str | None = Form(default=None),
):
    if not images:
        raise HTTPException(status_code=422, detail="At least one poster image is required")
    if len(images) > MAX_IMAGES:
        raise HTTPException(
            status_code=422,
            detail=f"At most {MAX_IMAGES} poster images are allowed",
        )

    cleaned_caption = caption.strip() if caption is not None else None
    if cleaned_caption is not None and len(cleaned_caption) > MAX_CAPTION_LENGTH:
        raise HTTPException(
            status_code=422,
            detail=f"Caption must be at most {MAX_CAPTION_LENGTH} characters",
        )
    if not cleaned_caption:
        cleaned_caption = None

    payloads: list[tuple[bytes, str]] = []
    for upload in images:
        media_type = (upload.content_type or "").split(";")[0].strip().lower()
        if media_type not in ALLOWED_IMAGE_TYPES:
            raise HTTPException(
                status_code=415,
                detail="Only JPEG, PNG, and WebP poster images are supported",
            )
        data = await upload.read(MAX_IMAGE_BYTES + 1)
        if not data:
            raise HTTPException(status_code=422, detail="Poster image is empty")
        if len(data) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=413, detail="Poster image must be at most 10 MB")
        payloads.append((data, media_type))

    try:
        return await run_in_threadpool(extract_poster, payloads, cleaned_caption)
    except MissingApiKeyError:
        raise HTTPException(
            status_code=503,
            detail="Poster extraction is not configured",
        )
    except ExtractionError:
        raise HTTPException(
            status_code=502,
            detail="Poster extraction failed",
        )
