import { BookOpen, FileText, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import api, { apiError } from '../api/client.js'
import Spinner from '../components/Spinner.jsx'

export default function Dashboard() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
  const [title, setTitle] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  const filtered = useMemo(
    () => projects.filter((project) => project.title.toLowerCase().includes(query.toLowerCase())),
    [projects, query],
  )

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => setProjects(data))
      .catch((error) => toast.error(apiError(error, 'Could not load projects')))
      .finally(() => setLoading(false))
  }, [])

  const createProject = async (event) => {
    event.preventDefault()
    if (!title.trim()) return
    setCreating(true)
    try {
      const { data } = await api.post('/projects', { title })
      toast.success('Project created')
      navigate(`/projects/${data.id}`)
    } catch (error) {
      toast.error(apiError(error, 'Could not create project'))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-teal-700">Dashboard</p>
          <h1 className="mt-2 text-4xl font-black text-slate-950">Your study projects</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            Upload PDFs, pull YouTube transcripts, and generate study guides, flashcards, quizzes, and tutor chat from one workspace.
          </p>
        </div>
        <form onSubmit={createProject} className="rounded-md border border-slate-200 bg-white p-5 shadow-soft">
          <label className="text-sm font-bold text-slate-700">New project</label>
          <div className="mt-3 flex gap-3">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Biology midterm, CS lecture 8..."
              className="min-w-0 flex-1 rounded-md border border-slate-200 px-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
            <button
              disabled={creating}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-black text-white transition hover:bg-teal-700 disabled:opacity-70"
            >
              <Plus size={18} />
              Create
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-md border border-slate-200 bg-white shadow-soft">
        <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-black text-slate-950">All projects</h2>
          <label className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects"
              className="h-10 w-full rounded-md border border-slate-200 pl-10 pr-3 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </label>
        </div>

        {loading ? (
          <div className="p-8">
            <Spinner label="Loading projects" />
          </div>
        ) : filtered.length ? (
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="rounded-md border border-slate-200 bg-[#fbfcfe] p-5 transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-soft"
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="grid h-11 w-11 place-items-center rounded-md bg-coral-100 text-coral-700">
                    <BookOpen size={22} />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
                    <FileText size={14} />
                    {project.source_count} sources
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-black text-slate-950">{project.title}</h3>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  Updated {new Date(project.updated_at).toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-8 text-sm font-semibold text-slate-500">No projects found.</div>
        )}
      </section>
    </div>
  )
}
