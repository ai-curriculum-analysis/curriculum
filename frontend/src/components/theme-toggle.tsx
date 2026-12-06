import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/use-theme'

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()
  const label = isDark ? 'Ativar modo claro' : 'Ativar modo escuro'

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={label}
      onPress={() => toggleTheme()}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  )
}
