import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from '@/components/theme-toggle'
import { cleanupViews, clickButton, renderView } from '@/test/test-utils'

describe('ThemeToggle (Dark Mode)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.style.colorScheme = ''
  })

  afterEach(() => {
    cleanupViews()
    document.documentElement.classList.remove('dark')
  })

  it('toggles dark class on documentElement and persists choice in localStorage', async () => {
    const view = await renderView(<ThemeToggle />)

    const button = view.container.querySelector('button') as HTMLButtonElement
    expect(button.getAttribute('aria-label')).toBe('Ativar modo escuro')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    await clickButton(button)

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('curriculum_theme')).toBe('dark')
    expect(button.getAttribute('aria-label')).toBe('Ativar modo claro')

    await clickButton(button)

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('curriculum_theme')).toBe('light')
    expect(button.getAttribute('aria-label')).toBe('Ativar modo escuro')
  })
})
