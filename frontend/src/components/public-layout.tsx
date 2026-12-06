import { Outlet } from 'react-router-dom'
import { AppHeader } from '@/components/app-header'

export function PublicLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <AppHeader />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <Outlet />
      </main>
    </div>
  )
}
