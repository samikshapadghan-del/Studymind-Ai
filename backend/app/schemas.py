from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class AuthPayload(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime

    model_config = {"from_attributes": True}


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class ProjectOut(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: datetime
    source_count: int = 0


class SourceOut(BaseModel):
    id: int
    kind: str
    filename: str | None = None
    url: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class YoutubePayload(BaseModel):
    url: str


class SummaryOut(BaseModel):
    summary: str


class Flashcard(BaseModel):
    front: str
    back: str


class FlashcardsOut(BaseModel):
    flashcards: list[Flashcard]


class QuizQuestion(BaseModel):
    question: str
    options: list[str] = Field(min_length=4, max_length=4)
    answer_index: int = Field(ge=0, le=3)
    explanation: str


class QuizOut(BaseModel):
    questions: list[QuizQuestion]


class QuizAttemptIn(BaseModel):
    score: int = Field(ge=0)
    total: int = Field(gt=0)


class QuizAttemptOut(BaseModel):
    id: int
    score: int
    total: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ProgressOut(BaseModel):
    attempts: list[QuizAttemptOut]
    average_score: float
    best_score: int


class ChatIn(BaseModel):
    message: str = Field(min_length=1)
    history: list[dict[str, str]] = Field(default_factory=list)


class ChatOut(BaseModel):
    reply: str
