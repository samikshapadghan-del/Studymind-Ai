import { useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useNavigate } from 'react-router-dom'
import { apiError } from '../api/client.js'
import Spinner from '../components/Spinner.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { AuthFrame, Field } from './Login.jsx'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await register(email, password)
      toast.success('Account created')
      navigate('/')
    } catch (error) {
      toast.error(apiError(error, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthFrame title="Create your workspace" subtitle="Start a project, upload materials, and let StudyMind AI shape the practice loop.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" value={email} onChange={setEmail} />
        <Field label="Password" type="password" value={password} onChange={setPassword} />
        <p className="text-xs font-medium text-slate-500">Use at least 8 characters.</p>
        <button className="h-11 w-full rounded-md bg-teal-600 text-sm font-black text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70">
          {loading ? <Spinner label="Creating" /> : 'Create account'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link to="/login" className="font-bold text-teal-700">
          Sign in
        </Link>
      </p>
    </AuthFrame>
  )
}
