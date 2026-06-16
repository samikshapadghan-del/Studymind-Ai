from pathlib import Path
from uuid import uuid4

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from .auth import create_access_token, get_current_user, get_password_hash, verify_password
from .content_utils import combine_sources, extract_pdf_text, fetch_youtube_transcript
from .database import Base, engine, get_db
from .models import Project, QuizAttempt, Source, User, utc_now
from .openai_service import chat_with_context, generate_flashcards, generate_quiz, generate_summary
from .schemas import (
    AuthPayload,
    ChatIn,
    ChatOut,
    FlashcardsOut,
    ProgressOut,
    ProjectCreate,
    ProjectOut,
    QuizAttemptIn,
    QuizAttemptOut,
    QuizOut,
    SourceOut,
    SummaryOut,
    Token,
    UserOut,
    YoutubePayload,
)

Base.metadata.create_all(bind=engine)

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(title="StudyMind AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serialize_project(project: Project) -> ProjectOut:
    return ProjectOut(
        id=project.id,
        title=project.title,
        created_at=project.created_at,
        updated_at=project.updated_at,
        source_count=len(project.sources),
    )


def get_owned_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.user_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def require_content(project: Project) -> str:
    content = combine_sources(project.sources)
    if not content:
        raise HTTPException(status_code=400, detail="Add a PDF or YouTube transcript first")
    return content


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/auth/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(payload: AuthPayload, db: Session = Depends(get_db)):
    existing = db.query(User).filter(func.lower(User.email) == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(email=payload.email.lower(), hashed_password=get_password_hash(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return Token(access_token=create_access_token(str(user.id)))


@app.post("/api/auth/login", response_model=Token)
def login(payload: AuthPayload, db: Session = Depends(get_db)):
    user = db.query(User).filter(func.lower(User.email) == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return Token(access_token=create_access_token(str(user.id)))


@app.get("/api/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@app.get("/api/projects", response_model=list[ProjectOut])
def list_projects(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    projects = (
        db.query(Project)
        .filter(Project.user_id == user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return [serialize_project(project) for project in projects]


@app.post("/api/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = Project(title=payload.title.strip(), user_id=user.id)
    db.add(project)
    db.commit()
    db.refresh(project)
    return serialize_project(project)


@app.get("/api/projects/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_project(get_owned_project(project_id, user, db))


@app.get("/api/projects/{project_id}/sources", response_model=list[SourceOut])
def list_sources(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    return project.sources


@app.post("/api/projects/{project_id}/upload-pdf", response_model=SourceOut, status_code=status.HTTP_201_CREATED)
async def upload_pdf(project_id: int, file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    original_name = file.filename or "upload.pdf"
    if file.content_type not in {"application/pdf", "application/octet-stream"} and not original_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Upload a PDF file")

    filename = f"{uuid4()}-{Path(original_name).name}"
    path = UPLOAD_DIR / filename
    path.write_bytes(await file.read())
    text = extract_pdf_text(path)

    source = Source(project_id=project.id, kind="pdf", filename=original_name, content=text)
    project.updated_at = utc_now()
    db.add(source)
    db.commit()
    db.refresh(source)
    return source


@app.post("/api/projects/{project_id}/youtube", response_model=SourceOut, status_code=status.HTTP_201_CREATED)
def add_youtube(project_id: int, payload: YoutubePayload, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    text = fetch_youtube_transcript(payload.url)
    source = Source(project_id=project.id, kind="youtube", url=payload.url, content=text)
    project.updated_at = utc_now()
    db.add(source)
    db.commit()
    db.refresh(source)
    return source


@app.get("/api/projects/{project_id}/study-guide", response_model=SummaryOut)
def study_guide(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    return SummaryOut(summary=generate_summary(require_content(project)))


@app.get("/api/projects/{project_id}/flashcards", response_model=FlashcardsOut)
def flashcards(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    return FlashcardsOut(flashcards=generate_flashcards(require_content(project)))


@app.get("/api/projects/{project_id}/quiz", response_model=QuizOut)
def quiz(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    return QuizOut(questions=generate_quiz(require_content(project)))


@app.post("/api/projects/{project_id}/chat", response_model=ChatOut)
def chat(project_id: int, payload: ChatIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    return ChatOut(reply=chat_with_context(require_content(project), payload.message, payload.history))


@app.post("/api/projects/{project_id}/progress", response_model=QuizAttemptOut, status_code=status.HTTP_201_CREATED)
def save_progress(project_id: int, payload: QuizAttemptIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.score > payload.total:
        raise HTTPException(status_code=400, detail="Score cannot exceed total")
    project = get_owned_project(project_id, user, db)
    attempt = QuizAttempt(project_id=project.id, user_id=user.id, score=payload.score, total=payload.total)
    project.updated_at = utc_now()
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return attempt


@app.get("/api/projects/{project_id}/progress", response_model=ProgressOut)
def progress(project_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_owned_project(project_id, user, db)
    attempts = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.project_id == project.id, QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.created_at.asc())
        .all()
    )
    percentages = [(attempt.score / attempt.total) * 100 for attempt in attempts if attempt.total]
    average = round(sum(percentages) / len(percentages), 1) if percentages else 0
    best = round(max(percentages), 1) if percentages else 0
    return ProgressOut(attempts=attempts, average_score=average, best_score=int(best))
