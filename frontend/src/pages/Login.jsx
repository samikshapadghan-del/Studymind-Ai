import { BrainCircuit } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import { apiError } from '../api/client.js'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome back')
      navigate('/')
    } catch (error) {
      toast.error(apiError(error, 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Welcome back" subtitle="Pick up your study projects where you left them.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" value={email} onChange={setEmail} />
        <Field label="Password" type="password" value={password} onChange={setPassword} />
        <button className="h-11 w-full rounded-md bg-teal-600 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70">
          {loading ? <Spinner label="Signing in" /> : 'Sign in'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        New here?{' '}
        <Link to="/register" className="font-bold text-teal-700">
          Create an account
        </Link>
      </p>
    </AuthFrame>
  )
}

export function AuthFrame({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-[#f7f8fb] lg:grid-cols-[1fr_0.9fr]">
      <section className="flex items-center px-6 py-10 sm:px-10 lg:px-16">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-md bg-teal-600 text-white">
              <BrainCircuit size={24} />
            </span>
            <span className="text-xl font-black text-slate-950">StudyMind AI</span>
          </div>
          <h1 className="text-4xl font-black text-slate-950">{title}</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">{subtitle}</p>
          <div className="mt-8 rounded-md border border-slate-200 bg-white p-6 shadow-soft">{children}</div>
        </div>
      </section>
      <section className="hidden bg-[#14313d] p-10 lg:block">
        <div className="flex h-full flex-col justify-between rounded-md border border-white/10 bg-white/5 p-8 text-white">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-teal-200">AI study cockpit</p>
            <h2 className="mt-5 max-w-lg text-5xl font-black leading-tight">
              Turn lectures, readings, and videos into practice.
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {['Summaries', 'Flashcards', 'Quiz scores'].map((item) => (
              <div key={item} className="rounded-md bg-white/10 p-4">
                <p className="text-sm font-bold text-teal-100">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export function Field({ label, type = 'text', value, onChange }) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        required
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      />
    </label>
  )
}
