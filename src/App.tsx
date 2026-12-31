import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { AppShell } from '@/app/layout/AppShell'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { GuestHero } from '@/features/home/GuestHero'
import { useCrossTabSync } from '@/features/game/store'
import { ThemeProvider, useTheme } from '@/features/theme/ThemeContext'
import { HomePage } from '@/pages/HomePage'
import { HistoryPage } from '@/pages/HistoryPage'
import { ImportPage } from '@/pages/ImportPage'
import { ImportReviewPage } from '@/pages/ImportReviewPage'
import { JoinPage } from '@/pages/JoinPage'
import { LobbyPage } from '@/pages/LobbyPage'
import { LoginPage } from '@/pages/LoginPage'
import { ManagePage } from '@/pages/ManagePage'
import { NewSessionPage } from '@/pages/NewSessionPage'
import { PlayPage } from '@/pages/PlayPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { SessionDetailsPage } from '@/pages/SessionDetailsPage'
import { SessionEditPage } from '@/pages/SessionEditPage'
import { SummaryPage } from '@/pages/SummaryPage'

const router = createBrowserRouter([
  { path: '/', element: <GuestHero /> },
  {
    element: <AppShell />,
    children: [
      { path: '/app', element: <HomePage /> },
      { path: '/history', element: <HistoryPage /> },
      { path: '/join', element: <JoinPage /> },
      { path: '/new', element: <NewSessionPage /> },
      { path: '/import', element: <ImportPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/s/:sessionId', element: <SessionDetailsPage /> },
      { path: '/s/:sessionId/edit', element: <SessionEditPage /> },
      { path: '/s/:sessionId/manage', element: <ManagePage /> },
      { path: '/s/:sessionId/import', element: <ImportPage /> },
      { path: '/s/:sessionId/import/review', element: <ImportReviewPage /> },
      { path: '/s/:sessionId/lobby', element: <LobbyPage /> },
      { path: '/s/:sessionId/play', element: <PlayPage /> },
      { path: '/s/:sessionId/summary', element: <SummaryPage /> },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <Navigate to="/" replace /> },
])

function AppToaster() {
  const { resolved } = useTheme()
  const dark = resolved === 'dark'
  return (
    <Toaster
      theme={resolved}
      position="top-center"
      toastOptions={{
        style: dark
          ? {
              background: '#12121A',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#F5F5F7',
            }
          : {
              background: '#FFFFFF',
              border: '1px solid rgba(0,0,0,0.08)',
              color: '#1d1d1f',
            },
      }}
    />
  )
}

export default function App() {
  useCrossTabSync()
  return (
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <AppToaster />
      </AuthProvider>
    </ThemeProvider>
  )
}
