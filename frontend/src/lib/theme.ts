export type Theme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'curriculum_theme'

const listeners = new Set<() => void>()

function getSystemTheme(): Theme {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark'
  }
  return 'light'
}

export function getStoredTheme(): Theme | null {
  if (typeof localStorage === 'undefined') return null
  const raw = localStorage.getItem(THEME_STORAGE_KEY)
  if (raw === 'dark' || raw === 'light') {
    return raw
  }
  return null
}

export function resolveTheme(): Theme {
  return getStoredTheme() ?? getSystemTheme()
}

export function applyThemeToDom(theme: Theme): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

export function setTheme(nextTheme: Theme): void {
  localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
  applyThemeToDom(nextTheme)
  for (const listener of listeners) {
    listener()
  }
}

export function toggleTheme(): Theme {
  const current =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
      ? 'dark'
      : resolveTheme()
  const next: Theme = current === 'dark' ? 'light' : 'dark'
  setTheme(next)
  return next
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function initTheme(): void {
  applyThemeToDom(resolveTheme())
}
