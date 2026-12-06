import { apiRequest } from '@/lib/api-client'
import type {
  LoginRequest,
  MeResponse,
  RegisterRequest,
  TokenResponse,
} from '@/types/api'

export async function loginApi(payload: LoginRequest): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  })
}

export async function registerApi(
  payload: RegisterRequest,
): Promise<TokenResponse | undefined> {
  return apiRequest<TokenResponse | undefined>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  })
}

export async function getMeApi(): Promise<MeResponse> {
  return apiRequest<MeResponse>('/api/users/me')
}
