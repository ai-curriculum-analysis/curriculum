import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AuthContext } from '@/contexts/auth-context-value'
import { getMeApi, loginApi, registerApi } from '@/lib/auth-api'
import {
  clearAuthTokens,
  hasStoredTokens,
  setAuthTokens,
  subscribeAuthChanges,
} from '@/lib/auth-storage'
import type { LoginRequest, MeResponse, RegisterRequest } from '@/types/api'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MeResponse | null>(null)
  const [hasTokens, setHasTokens] = useState<boolean>(() => hasStoredTokens())
  const [isLoading, setIsLoading] = useState<boolean>(() => hasStoredTokens())

  useEffect(() => {
    return subscribeAuthChanges(() => {
      const present = hasStoredTokens()
      setHasTokens(present)
      if (!present) {
        setUser(null)
        setIsLoading(false)
      }
    })
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadCurrentUser() {
      if (!hasStoredTokens()) {
        setIsLoading(false)
        return
      }

      try {
        const me = await getMeApi()
        if (!cancelled) {
          setUser(me)
        }
      } catch {
        if (!cancelled) {
          clearAuthTokens()
          setUser(null)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadCurrentUser()

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (payload: LoginRequest) => {
    const tokens = await loginApi(payload)
    setAuthTokens(tokens)
    try {
      const me = await getMeApi()
      setUser(me)
    } catch {
      // Even if /me fails transiently, tokens are valid until revoked
    }
  }, [])

  const register = useCallback(
    async (payload: RegisterRequest) => {
      const maybeTokens = await registerApi(payload)
      if (maybeTokens?.accessToken && maybeTokens?.refreshToken) {
        setAuthTokens(maybeTokens)
        try {
          const me = await getMeApi()
          setUser(me)
        } catch {
          // Ignore optional profile fetch failure
        }
        return
      }

      await login({
        email: payload.email,
        password: payload.password,
      })
    },
    [login],
  )

  const logout = useCallback(() => {
    clearAuthTokens()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: hasTokens,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
