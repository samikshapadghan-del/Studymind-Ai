import { LogOut, Sparkles } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function AppShell() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#f7f8fb]">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-3 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <span className="grid h-10 w-10 place-items-center rounded-md bg-teal-600 text-white">
              <Sparkles size={22} />
            </span>
            <span>
              <span className="block text-lg font-black leading-5 text-slate-950">StudyMind AI</span>
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Study workspace
              </span>
            </span>
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 shadow-sm transition hover:border-rose-200 hover:text-rose-700"
            title="Log out"
          >
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}
