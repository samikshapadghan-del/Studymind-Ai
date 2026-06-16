import {
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardList,
  FileText,
  Layers3,
  MessageSquareText,
  RefreshCw,
  Send,
  UploadCloud,
  Video,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useParams } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api, { apiError } from '../api/client.js'
import Spinner from '../components/Spinner.jsx'

const tabs = [
  { id: 'upload', label: 'Upload', icon: UploadCloud },
  { id: 'guide', label: 'Study Guide', icon: FileText },
  { id: 'flashcards', label: 'Flashcards', icon: Layers3 },
  { id: 'quiz', label: 'Quiz', icon: ClipboardList },
  { id: 'chat', label: 'Chat', icon: MessageSquareText },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
]

export default function ProjectPage() {
  const { projectId } = useParams()
  const [activeTab, setActiveTab] = useState('upload')
  const [project, setProject] = useState(null)
  const [sources, setSources] = useState([])
  const [loading, setLoading] = useState(true)

  const loadProject = async () => {
    const [{ data: projectData }, { data: sourceData }] = await Promise.all([
      api.get(`/projects/${projectId}`),
      api.get(`/projects/${projectId}/sources`),
    ])
    setProject(projectData)
    setSources(sourceData)
  }

  useEffect(() => {
    setLoading(true)
    loadProject()
      .catch((error) => toast.error(apiError(error, 'Could not load project')))
      .finally(() => setLoading(false))
  }, [projectId])

  if (loading) {
    return (
      <div className="rounded-md border border-slate-200 bg-white p-8 shadow-soft">
        <Spinner label="Loading project" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-teal-700">Project workspace</p>
          <h1 className="mt-2 text-4xl font-black text-slate-950">{project?.title}</h1>
          <p className="mt-3 text-sm font-semibold text-slate-500">
            {sources.length} source{sources.length === 1 ? '' : 's'} attached
          </p>
        </div>
        <div className="flex overflow-x-auto rounded-md border border-slate-200 bg-white p-1 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-black transition ${
                  selected ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            )
          })}
        </div>
      </header>

      {activeTab === 'upload' && (
        <UploadTab
          projectId={projectId}
          sources={sources}
          onChanged={async () => {
            await loadProject()
          }}
        />
      )}
      {activeTab === 'guide' && <StudyGuideTab projectId={projectId} hasSources={sources.length > 0} />}
      {activeTab === 'flashcards' && <FlashcardsTab projectId={projectId} hasSources={sources.length > 0} />}
      {activeTab === 'quiz' && <QuizTab projectId={projectId} hasSources={sources.length > 0} />}
      {activeTab === 'chat' && <ChatTab projectId={projectId} hasSources={sources.length > 0} />}
      {activeTab === 'progress' && <ProgressTab projectId={projectId} />}
    </div>
  )
}

function UploadTab({ projectId, sources, onChanged }) {
  const [file, setFile] = useState(null)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [addingVideo, setAddingVideo] = useState(false)

  const uploadPdf = async (event) => {
    event.preventDefault()
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    setUploading(true)
    try {
      await api.post(`/projects/${projectId}/upload-pdf`, formData)
      toast.success('PDF added')
      setFile(null)
      event.currentTarget.reset()
      await onChanged()
    } catch (error) {
      toast.error(apiError(error, 'Could not upload PDF'))
    } finally {
      setUploading(false)
    }
  }

  const addYoutube = async (event) => {
    event.preventDefault()
    if (!youtubeUrl.trim()) return
    setAddingVideo(true)
    try {
      await api.post(`/projects/${projectId}/youtube`, { url: youtubeUrl.trim() })
      toast.success('Transcript added')
      setYoutubeUrl('')
      await onChanged()
    } catch (error) {
      toast.error(apiError(error, 'Could not add YouTube transcript'))
    } finally {
      setAddingVideo(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="space-y-5">
        <form onSubmit={uploadPdf} className="rounded-md border border-slate-200 bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-teal-50 text-teal-700">
              <UploadCloud size={21} />
            </span>
            <div>
              <h2 className="text-lg font-black text-slate-950">Upload PDF</h2>
              <p className="text-sm font-medium text-slate-500">Readings, slides, notes, or textbook exports.</p>
            </div>
          </div>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
            className="mt-5 block w-full rounded-md border border-dashed border-slate-300 bg-slate-50 p-4 text-sm font-semibold text-slate-600 file:mr-4 file:rounded-md file:border-0 file:bg-teal-600 file:px-3 file:py-2 file:text-sm file:font-black file:text-white"
          />
          <button
            disabled={!file || uploading}
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? <Spinner label="Uploading" /> : <><UploadCloud size={18} /> Upload PDF</>}
          </button>
        </form>

        <form onSubmit={addYoutube} className="rounded-md border border-slate-200 bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-rose-50 text-rose-700">
              <Video size={21} />
            </span>
            <div>
              <h2 className="text-lg font-black text-slate-950">Add YouTube Link</h2>
              <p className="text-sm font-medium text-slate-500">Uses available captions as transcript context.</p>
            </div>
          </div>
          <input
            value={youtubeUrl}
            onChange={(event) => setYoutubeUrl(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="mt-5 h-11 w-full rounded-md border border-slate-200 px-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
          <button
            disabled={!youtubeUrl.trim() || addingVideo}
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-md bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {addingVideo ? <Spinner label="Adding" /> : <><Video size={18} /> Add Transcript</>}
          </button>
        </form>
      </section>

      <section className="rounded-md border border-slate-200 bg-white shadow-soft">
        <div className="border-b border-slate-200 p-5">
          <h2 className="text-lg font-black text-slate-950">Sources</h2>
        </div>
        {sources.length ? (
          <div className="divide-y divide-slate-100">
            {sources.map((source) => (
              <div key={source.id} className="flex items-start gap-4 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-700">
                  {source.kind === 'youtube' ? <Video size={20} /> : <FileText size={20} />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-slate-950">
                    {source.filename || source.url || `Source ${source.id}`}
                  </p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                    {source.kind} added {new Date(source.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-sm font-semibold text-slate-500">Add a PDF or transcript to unlock AI study tools.</div>
        )}
      </section>
    </div>
  )
}

function StudyGuideTab({ projectId, hasSources }) {
  const [summary, setSummary] = useState('')
  const [loading, setLoading] = useState(false)

  const generate = async () => {
    if (!hasSources) return toast.error('Add a source first')
    setLoading(true)
    try {
      const { data } = await api.get(`/projects/${projectId}/study-guide`)
      setSummary(data.summary)
      toast.success('Study guide ready')
    } catch (error) {
      toast.error(apiError(error, 'Could not generate study guide'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white shadow-soft">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-950">Unified Study Guide</h2>
          <p className="text-sm font-medium text-slate-500">A single set of notes from every attached source.</p>
        </div>
        <button
          onClick={generate}
          disabled={loading || !hasSources}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <Spinner label="Generating" /> : <><RefreshCw size={18} /> Generate</>}
        </button>
      </div>
      <div className="prose-study min-h-80 whitespace-pre-wrap p-6 text-slate-700">
        {summary || 'Generate a study guide after adding content.'}
      </div>
    </section>
  )
}

function FlashcardsTab({ projectId, hasSources }) {
  const [cards, setCards] = useState([])
  const [flipped, setFlipped] = useState({})
  const [loading, setLoading] = useState(false)

  const generate = async () => {
    if (!hasSources) return toast.error('Add a source first')
    setLoading(true)
    try {
      const { data } = await api.get(`/projects/${projectId}/flashcards`)
      setCards(data.flashcards || [])
      setFlipped({})
      toast.success('Flashcards ready')
    } catch (error) {
      toast.error(apiError(error, 'Could not generate flashcards'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-950">Flashcards</h2>
          <p className="text-sm font-medium text-slate-500">Twenty active recall cards with flip animation.</p>
        </div>
        <button
          onClick={generate}
          disabled={loading || !hasSources}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <Spinner label="Generating" /> : <><RefreshCw size={18} /> Generate</>}
        </button>
      </div>

      {cards.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((card, index) => (
            <button
              key={`${card.front}-${index}`}
              onClick={() => setFlipped((current) => ({ ...current, [index]: !current[index] }))}
              className={`study-card h-56 text-left ${flipped[index] ? 'is-flipped' : ''}`}
            >
              <span className="study-card-inner relative block h-full w-full">
                <span className="study-card-face absolute inset-0 flex flex-col justify-between rounded-md border border-slate-200 bg-white p-5 shadow-soft">
                  <span className="text-xs font-black uppercase tracking-wide text-teal-700">Question {index + 1}</span>
                  <span className="text-lg font-black leading-7 text-slate-950">{card.front}</span>
                  <span className="text-xs font-bold text-slate-400">Click to flip</span>
                </span>
                <span className="study-card-face study-card-back absolute inset-0 flex flex-col justify-between rounded-md border border-teal-200 bg-teal-50 p-5 shadow-soft">
                  <span className="text-xs font-black uppercase tracking-wide text-teal-700">Answer</span>
                  <span className="text-base font-bold leading-7 text-slate-900">{card.back}</span>
                  <span className="text-xs font-bold text-teal-700">Click to return</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <EmptyState label="Generate flashcards after adding content." />
      )}
    </section>
  )
}

function QuizTab({ projectId, hasSources }) {
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  const score = useMemo(
    () => questions.reduce((total, question, index) => total + (answers[index] === question.answer_index ? 1 : 0), 0),
    [answers, questions],
  )

  const generate = async () => {
    if (!hasSources) return toast.error('Add a source first')
    setLoading(true)
    try {
      const { data } = await api.get(`/projects/${projectId}/quiz`)
      setQuestions(data.questions || [])
      setAnswers({})
      setSubmitted(false)
      toast.success('Quiz ready')
    } catch (error) {
      toast.error(apiError(error, 'Could not generate quiz'))
    } finally {
      setLoading(false)
    }
  }

  const submit = async () => {
    if (Object.keys(answers).length !== questions.length) {
      toast.error('Answer every question first')
      return
    }
    setSubmitted(true)
    try {
      await api.post(`/projects/${projectId}/progress`, { score, total: questions.length })
      toast.success(`Score saved: ${score}/${questions.length}`)
    } catch (error) {
      toast.error(apiError(error, 'Could not save score'))
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-950">MCQ Quiz</h2>
          <p className="text-sm font-medium text-slate-500">Ten generated questions with explanations and saved score.</p>
        </div>
        <button
          onClick={generate}
          disabled={loading || !hasSources}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? <Spinner label="Generating" /> : <><RefreshCw size={18} /> Generate</>}
        </button>
      </div>

      {questions.length ? (
        <div className="space-y-4">
          {questions.map((question, questionIndex) => (
            <div key={`${question.question}-${questionIndex}`} className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-black uppercase tracking-wide text-teal-700">Question {questionIndex + 1}</p>
              <h3 className="mt-2 text-lg font-black leading-7 text-slate-950">{question.question}</h3>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {question.options.map((option, optionIndex) => {
                  const selected = answers[questionIndex] === optionIndex
                  const correct = submitted && optionIndex === question.answer_index
                  const wrong = submitted && selected && !correct
                  return (
                    <button
                      key={option}
                      onClick={() => !submitted && setAnswers((current) => ({ ...current, [questionIndex]: optionIndex }))}
                      className={`rounded-md border p-3 text-left text-sm font-bold transition ${
                        correct
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : wrong
                            ? 'border-rose-300 bg-rose-50 text-rose-800'
                            : selected
                              ? 'border-teal-400 bg-teal-50 text-teal-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                      }`}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
              {submitted && (
                <p className="mt-4 rounded-md bg-slate-50 p-3 text-sm font-semibold leading-6 text-slate-600">
                  {question.explanation}
                </p>
              )}
            </div>
          ))}
          <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xl font-black text-slate-950">
              {submitted ? `Score: ${score}/${questions.length}` : `${Object.keys(answers).length}/${questions.length} answered`}
            </p>
            <button
              onClick={submit}
              disabled={submitted}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <CheckCircle2 size={18} />
              Submit Quiz
            </button>
          </div>
        </div>
      ) : (
        <EmptyState label="Generate a quiz after adding content." />
      )}
    </section>
  )
}

function ChatTab({ projectId, hasSources }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Ask a question about your uploaded study material.' },
  ])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (event) => {
    event.preventDefault()
    if (!message.trim()) return
    if (!hasSources) return toast.error('Add a source first')
    const nextUserMessage = { role: 'user', content: message.trim() }
    const history = messages.filter((item) => item.role !== 'system')
    setMessages((current) => [...current, nextUserMessage])
    setMessage('')
    setLoading(true)
    try {
      const { data } = await api.post(`/projects/${projectId}/chat`, {
        message: nextUserMessage.content,
        history,
      })
      setMessages((current) => [...current, { role: 'assistant', content: data.reply }])
    } catch (error) {
      toast.error(apiError(error, 'Chat failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white shadow-soft">
      <div className="flex items-center gap-3 border-b border-slate-200 p-5">
        <span className="grid h-10 w-10 place-items-center rounded-md bg-teal-50 text-teal-700">
          <Bot size={21} />
        </span>
        <div>
          <h2 className="text-lg font-black text-slate-950">Context-Aware Chat</h2>
          <p className="text-sm font-medium text-slate-500">Answers are grounded in the attached project sources.</p>
        </div>
      </div>
      <div className="h-[520px] overflow-y-auto bg-slate-50 p-5">
        <div className="space-y-4">
          {messages.map((item, index) => (
            <div key={`${item.role}-${index}`} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-md px-4 py-3 text-sm font-semibold leading-6 shadow-sm ${
                  item.role === 'user'
                    ? 'bg-teal-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {item.content}
              </div>
            </div>
          ))}
          {loading && <Spinner label="Thinking" />}
          <div ref={bottomRef} />
        </div>
      </div>
      <form onSubmit={sendMessage} className="flex gap-3 border-t border-slate-200 p-4">
        <input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Ask for clarification, examples, or practice..."
          className="h-11 min-w-0 flex-1 rounded-md border border-slate-200 px-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
        <button
          disabled={loading || !message.trim()}
          className="inline-flex h-11 items-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Send size={18} />
          Send
        </button>
      </form>
    </section>
  )
}

function ProgressTab({ projectId }) {
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .get(`/projects/${projectId}/progress`)
      .then(({ data }) => setProgress(data))
      .catch((error) => toast.error(apiError(error, 'Could not load progress')))
      .finally(() => setLoading(false))
  }, [projectId])

  const chartData = useMemo(
    () =>
      (progress?.attempts || []).map((attempt, index) => ({
        name: `Try ${index + 1}`,
        score: Math.round((attempt.score / attempt.total) * 100),
        raw: `${attempt.score}/${attempt.total}`,
      })),
    [progress],
  )

  if (loading) {
    return (
      <section className="rounded-md border border-slate-200 bg-white p-8 shadow-soft">
        <Spinner label="Loading progress" />
      </section>
    )
  }

  return (
    <section className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Attempts" value={progress?.attempts?.length || 0} />
        <Metric label="Average" value={`${progress?.average_score || 0}%`} />
        <Metric label="Best" value={`${progress?.best_score || 0}%`} />
      </div>
      <div className="rounded-md border border-slate-200 bg-white p-5 shadow-soft">
        <h2 className="text-lg font-black text-slate-950">Quiz Scores</h2>
        <div className="mt-5 h-96">
          {chartData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value, _name, item) => [`${value}% (${item.payload.raw})`, 'Score']} />
                <Bar dataKey="score" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="Complete a quiz to see score history." />
          )}
        </div>
      </div>
    </section>
  )
}

function Metric({ label, value }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-5 shadow-soft">
      <p className="text-sm font-black uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
    </div>
  )
}

function EmptyState({ label }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-semibold text-slate-500">
      {label}
    </div>
  )
}
