import { useState, lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Navbar, Footer } from './components/layout'
import { HomePage } from './pages/HomePage'
import { AuthProvider } from './context'
import { AuthModal, ProtectedRoute } from './components/auth'
import { Container, Skeleton } from './components/ui'

const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
)
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
)
const SignUpPage = lazy(() =>
  import('./pages/SignUpPage').then((m) => ({ default: m.SignUpPage }))
)
const LeaderboardPage = lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage }))
)
const AchievementsPage = lazy(() =>
  import('./pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
)
const AiCoachPage = lazy(() =>
  import('./pages/AiCoachPage').then((m) => ({ default: m.AiCoachPage }))
)

function RouteFallback() {
  return (
    <Container size="lg" className="py-16 space-y-6 animate-pulse">
      <Skeleton variant="rectangular" className="h-10 w-56 rounded-xl" />
      <Skeleton variant="rectangular" className="h-64 w-full rounded-2xl" />
    </Container>
  )
}

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin')

  const handleOpenAuth = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode)
    setAuthModalOpen(true)
  }

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-[#0b0e14] text-[#e2e8f0] flex flex-col font-sans selection:bg-amber-500/30 selection:text-white">
          {/* Navigation Bar */}
          <Navbar onOpenLoginModal={() => handleOpenAuth('signin')} />

          {/* Page Routing */}
          <main className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route
                  path="/"
                  element={
                    <HomePage
                      onOpenLoginModal={() => handleOpenAuth('signup')}
                      onStartTyping={() => {
                        const el = document.getElementById('typing-arena')
                        if (el) el.scrollIntoView({ behavior: 'smooth' })
                      }}
                    />
                  }
                />
                {/* AI Typing Coach Route */}
                <Route path="/ai-coach" element={<AiCoachPage />} />

                {/* Leaderboard Route */}
                <Route path="/leaderboard" element={<LeaderboardPage />} />

                {/* Achievements & XP Route */}
                <Route path="/achievements" element={<AchievementsPage />} />

                {/* Authentication Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignUpPage />} />

                {/* Protected Typist Profile Route */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                {/* Fallback route */}
                <Route
                  path="*"
                  element={
                    <HomePage
                      onOpenLoginModal={() => handleOpenAuth('signup')}
                      onStartTyping={() => {
                        const el = document.getElementById('typing-arena')
                        if (el) el.scrollIntoView({ behavior: 'smooth' })
                      }}
                    />
                  }
                />
              </Routes>
            </Suspense>
          </main>

          {/* Footer */}
          <Footer />

          {/* Supabase Authentication Modal (Sign In / Sign Up) */}
          {authModalOpen && (
            <AuthModal
              isOpen={authModalOpen}
              onClose={() => setAuthModalOpen(false)}
              initialMode={authModalMode}
            />
          )}
        </div>
      </Router>
    </AuthProvider>
  )
}
