import { Outlet } from 'react-router-dom'
import { AppHeader } from '@/components/app-header'

export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
