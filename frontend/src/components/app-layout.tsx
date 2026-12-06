import { Link, Outlet } from 'react-router-dom'
import { FileText, LogOut, User } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'

export function AppLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-svh flex-col bg-muted/30">
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-heading text-base font-semibold tracking-tight text-foreground"
          >
            <div className="flex size-8 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <FileText className="size-4" />
            </div>
            <span>Curriculum AI</span>
          </Link>

          <div className="flex items-center gap-2.5">
            {user && (
              <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex">
                <User className="size-4" />
                <span className="font-medium text-foreground">{user.name}</span>
                <span className="text-xs">({user.email})</span>
              </div>
            )}
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onPress={logout}
            >
              <LogOut className="size-4" />
              <span>Sair</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
