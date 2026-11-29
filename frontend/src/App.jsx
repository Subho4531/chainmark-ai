import { useEffect } from 'react'
import { usePath, navigate } from './routerState'
import { AuthProvider, useAuth } from './auth/AuthContext'
import AuthPage from './auth/AuthPage'
import Landing from './Landing'
import Testbench from './Testbench'
import DocsPortal from './docs/DocsPortal'
import DashboardLayout from './dashboard/DashboardLayout'

const DASHBOARD_PATHS = ['/dashboard', '/playground', '/api-keys']

function AppRouter() {
  const path = usePath()
  const { user, loading } = useAuth()
  const isProtected = DASHBOARD_PATHS.includes(path) || path.startsWith('/dashboard/')
  const isAuthRoute = path === '/login' || path === '/signup'
  const isPublicDocs = path === '/docs' || path.startsWith('/docs/')

  useEffect(() => {
    if (!loading && user && isAuthRoute) {
      navigate('/dashboard')
    }
  }, [loading, user, isAuthRoute])

  if (path === '/testbench') {
    return <Testbench />
  }

  if (isPublicDocs) {
    const slug = path.startsWith('/docs/') ? path.slice('/docs/'.length) : 'overview'
    return (
      <DocsPortal
        variant="standalone"
        initialDocId={slug || 'overview'}
        onNavigateDoc={(id) => navigate(id === 'overview' ? '/docs' : `/docs/${id}`)}
      />
    )
  }

  if (isAuthRoute) {
    if (loading) {
      return <div className="auth-loading">Checking workspace session…</div>
    }
    return <AuthPage mode={path === '/signup' ? 'signup' : 'login'} redirectTo="/dashboard" />
  }

  if (isProtected) {
    if (loading) {
      return <div className="auth-loading">Verifying session…</div>
    }
    if (!user) {
      return <AuthPage mode="login" redirectTo={path} />
    }
    return <DashboardLayout />
  }

  return <Landing />
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  )
}
