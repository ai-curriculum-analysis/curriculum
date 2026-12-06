import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '@/App'
import { AuthProvider } from '@/contexts/auth-context'
import { apiRequest } from '@/lib/api-client'
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from '@/lib/auth-storage'
import {
  cleanupViews,
  flushAsync,
  renderView,
  setNativeValue,
  submitForm,
} from '@/test/test-utils'

describe('Authentication, route guards and 401 refresh', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    cleanupViews()
    clearAuthTokens()
  })

  it('redirects unauthenticated users from protected route / to /login', async () => {
    const view = await renderView(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    )
    await flushAsync()

    expect(view.container.textContent).toContain('Entrar na sua conta')
    expect(view.container.querySelector('#login-email')).not.toBeNull()
  })

  it('logs in, stores tokens in localStorage and renders protected jobs page', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/api/auth/login')) {
        return new Response(
          JSON.stringify({
            accessToken: 'access-jwt-123',
            refreshToken: 'refresh-token-456',
            tokenType: 'Bearer',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.endsWith('/api/users/me')) {
        return new Response(
          JSON.stringify({
            id: 'u-1',
            name: 'Maria Silva',
            email: 'maria@empresa.com',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/api/jobs')) {
        return new Response(
          JSON.stringify({
            content: [],
            page: 0,
            size: 10,
            totalElements: 0,
            totalPages: 0,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    const view = await renderView(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    )

    const emailInput = view.container.querySelector(
      '#login-email',
    ) as HTMLInputElement
    const passwordInput = view.container.querySelector(
      '#login-password',
    ) as HTMLInputElement
    const form = view.container.querySelector('form') as HTMLFormElement

    await setNativeValue(emailInput, 'maria@empresa.com')
    await setNativeValue(passwordInput, 'Senha@123')
    await submitForm(form)
    await flushAsync()

    expect(getAccessToken()).toBe('access-jwt-123')
    expect(getRefreshToken()).toBe('refresh-token-456')
    expect(fetchMock).toHaveBeenCalled()
    expect(view.container.textContent).toContain('Vagas de Emprego')
    expect(view.container.textContent).toContain('Maria Silva')
  })

  it('validates registration password client-side and auto-logs in after 201 register', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/api/auth/register')) {
        return new Response('', { status: 201 })
      }
      if (url.endsWith('/api/auth/login')) {
        return new Response(
          JSON.stringify({
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
            tokenType: 'Bearer',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.endsWith('/api/users/me')) {
        return new Response(
          JSON.stringify({
            id: 'u-2',
            name: 'Carlos Souza',
            email: 'carlos@empresa.com',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      if (url.includes('/api/jobs')) {
        return new Response(
          JSON.stringify({
            content: [],
            page: 0,
            size: 10,
            totalElements: 0,
            totalPages: 0,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }
      return new Response(null, { status: 404 })
    })

    const view = await renderView(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>,
    )

    const nameInput = view.container.querySelector(
      '#register-name',
    ) as HTMLInputElement
    const emailInput = view.container.querySelector(
      '#register-email',
    ) as HTMLInputElement
    const passwordInput = view.container.querySelector(
      '#register-password',
    ) as HTMLInputElement
    const form = view.container.querySelector('form') as HTMLFormElement

    await setNativeValue(nameInput, 'Carlos Souza')
    await setNativeValue(emailInput, 'carlos@empresa.com')
    await setNativeValue(passwordInput, 'fraca123')
    await submitForm(form)

    expect(view.container.textContent).toContain(
      'A senha deve conter letra maiúscula, minúscula, número e caractere especial.',
    )

    await setNativeValue(passwordInput, 'Forte@123')
    await submitForm(form)
    await flushAsync()

    expect(getAccessToken()).toBe('new-access')
    expect(view.container.textContent).toContain('Vagas de Emprego')
  })

  it('automatically refreshes token on 401 and retries original request', async () => {
    setAuthTokens({
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
    })

    let meAttempts = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input)
      const headers = (init?.headers ?? {}) as Record<string, string>

      if (url.endsWith('/api/users/me')) {
        meAttempts += 1
        if (headers.Authorization === 'Bearer expired-access') {
          return new Response(
            JSON.stringify({ status: 401, message: 'Expired token' }),
            { status: 401, headers: { 'Content-Type': 'application/json' } },
          )
        }
        if (headers.Authorization === 'Bearer refreshed-access') {
          return new Response(
            JSON.stringify({
              id: 'u-99',
              name: 'Ana',
              email: 'ana@empresa.com',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          )
        }
      }

      if (url.endsWith('/api/auth/refresh')) {
        return new Response(
          JSON.stringify({
            accessToken: 'refreshed-access',
            refreshToken: 'rotated-refresh',
            tokenType: 'Bearer',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        )
      }

      return new Response(null, { status: 404 })
    })

    const result = await apiRequest<{ id: string; name: string }>('/api/users/me')

    expect(meAttempts).toBe(2)
    expect(result.name).toBe('Ana')
    expect(getAccessToken()).toBe('refreshed-access')
    expect(getRefreshToken()).toBe('rotated-refresh')
  })
})
