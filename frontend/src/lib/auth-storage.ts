import type { TokenResponse } from '@/types/api'

const ACCESS_TOKEN_KEY = 'curriculum_access_token'
const REFRESH_TOKEN_KEY = 'curriculum_refresh_token'

type AuthChangeListener = () => void

const listeners = new Set<AuthChangeListener>()

function notifyListeners() {
  for (const listener of listeners) {
    listener()
  }
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setAuthTokens(tokens: Pick<TokenResponse, 'accessToken' | 'refreshToken'>): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken)
  notifyListeners()
}

export function clearAuthTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  notifyListeners()
}

export function hasStoredTokens(): boolean {
  return Boolean(getAccessToken() || getRefreshToken())
}

export function subscribeAuthChanges(listener: AuthChangeListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
