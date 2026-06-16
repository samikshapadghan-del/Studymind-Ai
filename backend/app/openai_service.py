import json
import os
from typing import Any

from fastapi import HTTPException
from openai import OpenAI

from .content_utils import chunk_text

MODEL = os.getenv("OPENAI_MODEL", "gpt-4o")


def _client() -> OpenAI:
    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured")
    return OpenAI()


def _chat(messages: list[dict[str, str]], temperature: float = 0.3, json_mode: bool = False) -> str:
    kwargs: dict[str, Any] = {
        "model": MODEL,
        "messages": messages,
        "temperature": temperature,
    }
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}

    response = _client().chat.completions.create(**kwargs)
    return response.choices[0].message.content or ""


def _parse_json(content: str) -> dict[str, Any]:
    try:
        return json.loads(content)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=502, detail="AI returned malformed JSON") from exc


def _condense_context(content: str) -> str:
    chunks = chunk_text(content)
    if len(chunks) == 1:
        return chunks[0]

    partials = []
    for idx, chunk in enumerate(chunks, start=1):
        partial = _chat(
            [
                {"role": "system", "content": "Summarize study material into dense, accurate notes with key definitions, formulas, examples, and likely exam points."},
                {"role": "user", "content": f"Chunk {idx}/{len(chunks)}:\n\n{chunk}"},
            ],
            temperature=0.2,
        )
        partials.append(partial)
    return "\n\n".join(partials)


def generate_summary(content: str) -> str:
    condensed = _condense_context(content)
    return _chat(
        [
            {"role": "system", "content": "You create clear study guides from mixed learning sources. Use headings, concise explanations, key terms, and a final checklist."},
            {"role": "user", "content": f"Create a unified study guide from this material:\n\n{condensed}"},
        ],
        temperature=0.25,
    )


def generate_flashcards(content: str) -> list[dict[str, str]]:
    condensed = _condense_context(content)
    data = _parse_json(
        _chat(
            [
                {"role": "system", "content": "Return strict JSON only. Create useful study flashcards with concise prompts and answers."},
                {"role": "user", "content": 'Create exactly 20 flashcards from this material. JSON shape: {"flashcards":[{"front":"...","back":"..."}]}.\n\n' + condensed},
            ],
            temperature=0.35,
            json_mode=True,
        )
    )
    return data.get("flashcards", [])[:20]


def generate_quiz(content: str) -> list[dict[str, Any]]:
    condensed = _condense_context(content)
    data = _parse_json(
        _chat(
            [
                {"role": "system", "content": "Return strict JSON only. Write fair, unambiguous multiple choice questions for studying."},
                {"role": "user", "content": 'Create exactly 10 MCQs. Each question has 4 options, zero-based answer_index, and explanation. JSON shape: {"questions":[{"question":"...","options":["A","B","C","D"],"answer_index":0,"explanation":"..."}]}.\n\n' + condensed},
            ],
            temperature=0.35,
            json_mode=True,
        )
    )
    return data.get("questions", [])[:10]


def chat_with_context(content: str, message: str, history: list[dict[str, str]]) -> str:
    condensed = _condense_context(content)
    safe_history = [
        item for item in history[-8:]
        if item.get("role") in {"user", "assistant"} and item.get("content")
    ]
    return _chat(
        [
            {"role": "system", "content": "You are StudyMind AI, a helpful tutor. Answer only from the provided study context when possible, say when the context is missing, and teach step by step."},
            {"role": "user", "content": f"Study context:\n\n{condensed}"},
            *safe_history,
            {"role": "user", "content": message},
        ],
        temperature=0.35,
    )
