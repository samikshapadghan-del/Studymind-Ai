import re
from pathlib import Path

import fitz
from fastapi import HTTPException
from youtube_transcript_api import YouTubeTranscriptApi


def extract_pdf_text(path: Path) -> str:
    try:
        doc = fitz.open(path)
        pages = [page.get_text("text") for page in doc]
        text = "\n\n".join(page.strip() for page in pages if page.strip())
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not parse PDF") from exc

    if not text.strip():
        raise HTTPException(status_code=400, detail="PDF did not contain readable text")
    return text


def extract_video_id(url: str) -> str:
    patterns = [
        r"(?:youtube\.com/watch\?v=|youtu\.be/)([^&?/]+)",
        r"youtube\.com/embed/([^&?/]+)",
        r"youtube\.com/shorts/([^&?/]+)",
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise HTTPException(status_code=400, detail="Could not find a YouTube video id in that URL")


def fetch_youtube_transcript(url: str) -> str:
    video_id = extract_video_id(url)
    try:
        transcript = YouTubeTranscriptApi.get_transcript(video_id)
    except AttributeError:
        transcript = YouTubeTranscriptApi().fetch(video_id)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not fetch a transcript for that video") from exc

    lines: list[str] = []
    for item in transcript:
        if isinstance(item, dict):
            text = item.get("text", "")
        else:
            text = getattr(item, "text", "")
        if text:
            lines.append(text.replace("\n", " ").strip())

    text = " ".join(lines)
    if not text:
        raise HTTPException(status_code=400, detail="Transcript was empty")
    return text


def chunk_text(text: str, max_chars: int = 12000, overlap: int = 800) -> list[str]:
    normalized = re.sub(r"\n{3,}", "\n\n", text).strip()
    if len(normalized) <= max_chars:
        return [normalized]

    chunks: list[str] = []
    start = 0
    while start < len(normalized):
        end = min(start + max_chars, len(normalized))
        if end < len(normalized):
            paragraph_break = normalized.rfind("\n\n", start, end)
            sentence_break = normalized.rfind(". ", start, end)
            break_at = max(paragraph_break, sentence_break)
            if break_at > start + max_chars * 0.55:
                end = break_at + 1
        chunks.append(normalized[start:end].strip())
        if end >= len(normalized):
            break
        start = max(0, end - overlap)
    return [chunk for chunk in chunks if chunk]


def combine_sources(sources) -> str:
    sections = []
    for source in sources:
        label = source.filename or source.url or f"Source {source.id}"
        sections.append(f"### {source.kind.upper()}: {label}\n{source.content}")
    return "\n\n".join(sections).strip()
