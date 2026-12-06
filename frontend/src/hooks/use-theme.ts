import { useEffect, useSyncExternalStore } from 'react'
import {
  applyThemeToDom,
  resolveTheme,
  setTheme,
  subscribeTheme,
  toggleTheme,
  type Theme,
} from '@/lib/theme'

export function useTheme() {
  const theme = useSyncExternalStore<Theme>(
    subscribeTheme,
    resolveTheme,
    (): Theme => 'light',
  )

  useEffect(() => {
    applyThemeToDom(theme)
  }, [theme])

  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  }
}
