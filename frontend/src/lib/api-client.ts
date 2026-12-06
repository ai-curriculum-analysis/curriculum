import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from '@/lib/auth-storage'
import type { ErrorResponse, TokenResponse } from '@/types/api'

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:8080'

export class ApiError extends Error {
  readonly status: number
  readonly errors: Record<string, string>

  constructor(status: number, message: string, errors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

let inflightRefresh: Promise<string | null> | null = null

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const text = await response.text()
    if (text) {
      const parsed = JSON.parse(text) as Partial<ErrorResponse>
      return new ApiError(
        parsed.status ?? response.status,
        parsed.message || response.statusText || 'Erro na requisição',
        parsed.errors ?? {},
      )
    }
  } catch {
    // Fallback if response body is not valid JSON
  }
  return new ApiError(response.status, response.statusText || 'Erro na requisição')
}

export async function refreshAccessToken(): Promise<string | null> {
  if (inflightRefresh) {
    return inflightRefresh
  }

  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    clearAuthTokens()
    return null
  }

  inflightRefresh = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      })

      if (!response.ok) {
        clearAuthTokens()
        return null
      }

      const data = (await response.json()) as TokenResponse
      setAuthTokens(data)
      return data.accessToken
    } catch {
      clearAuthTokens()
      return null
    } finally {
      inflightRefresh = null
    }
  })()

  return inflightRefresh
}

export interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>
  skipAuth?: boolean
}

export async function fetchWithAuth(
  path: string,
  options: ApiRequestOptions = {},
): Promise<Response> {
  const { skipAuth = false, headers = {}, ...rest } = options
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`

  const buildHeaders = (token: string | null): Record<string, string> => {
    const merged: Record<string, string> = { ...headers }
    if (!skipAuth && token) {
      merged.Authorization = `Bearer ${token}`
    }
    return merged
  }

  let token = skipAuth ? null : getAccessToken()
  if (!skipAuth && !token && getRefreshToken()) {
    token = await refreshAccessToken()
  }

  let response = await fetch(url, {
    ...rest,
    headers: buildHeaders(token),
  })

  if (response.status === 401 && !skipAuth) {
    const newToken = await refreshAccessToken()
    if (newToken) {
      response = await fetch(url, {
        ...rest,
        headers: buildHeaders(newToken),
      })
    }
  }

  return response
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { ...options.headers }
  if (
    options.body !== undefined &&
    !(options.body instanceof FormData) &&
    !headers['Content-Type']
  ) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetchWithAuth(path, {
    ...options,
    headers,
  })

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}
