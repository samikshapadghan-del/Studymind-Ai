# StudyMind AI

Full-stack AI study assistant with a FastAPI backend, React/Tailwind frontend, SQLite persistence, PDF and YouTube transcript ingestion, and GPT-4o study tools.

## Run Locally

1. Configure backend environment:

```powershell
Copy-Item backend\.env.example backend\.env
```

Set `OPENAI_API_KEY` and replace `JWT_SECRET_KEY` in `backend\.env`.

2. Start the backend:

```powershell
backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

3. Start the frontend:

```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173`.

## Features

- JWT register/login authentication
- Project dashboard
- PDF upload with PyMuPDF parsing
- YouTube transcript ingestion with `youtube-transcript-api`
- GPT-4o study guide, 20 flashcards, 10-question MCQ quiz, and context-aware chat
- Smart chunking and condensation for long sources
- Quiz score tracking with a Recharts progress chart
