import { Link, useLocation } from 'react-router-dom'
import { FileText, LogOut, User } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'

export function AppHeader() {
  const { user, isAuthenticated, logout } = useAuth()
  const location = useLocation()

  return (
    <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            to={isAuthenticated ? '/' : '/login'}
            className="flex items-center gap-2.5 font-heading text-base font-semibold tracking-tight text-foreground"
          >
            <div className="flex size-8 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <FileText className="size-4" />
            </div>
            <span>Curriculum AI</span>
          </Link>

          {isAuthenticated && (
            <nav className="hidden items-center gap-4 text-sm sm:flex">
              <Link
                to="/"
                className={
                  location.pathname === '/' ||
                  location.pathname.startsWith('/jobs')
                    ? 'font-medium text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }
              >
                Vagas
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {isAuthenticated && user && (
            <div className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
              <User className="size-4" />
              <span className="font-medium text-foreground">{user.name}</span>
              <span className="text-xs">({user.email})</span>
            </div>
          )}

          <ThemeToggle />

          {isAuthenticated ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onPress={logout}
            >
              <LogOut className="size-4" />
              <span>Sair</span>
            </Button>
          ) : location.pathname === '/register' ? (
            <Link
              to="/login"
              className="inline-flex h-8 items-center justify-center rounded-4xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Entrar
            </Link>
          ) : (
            <Link
              to="/register"
              className="inline-flex h-8 items-center justify-center rounded-4xl border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Criar conta
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
