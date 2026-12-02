import { useAuthStore } from '@/store/useAuthStore'
import type { ApiResponse } from './interfaces'

export const API_BASE_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5116/api'
).replace(/\/+$/, '')

export class ApiError extends Error {
  status: number
  payload?: unknown

  constructor(status: number, message: string, payload?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  token?: string | null
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}`
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, headers: customHeaders, token: overrideToken, ...rest } = options
  const token = overrideToken !== undefined ? overrideToken : useAuthStore.getState().accessToken

  const headers = new Headers(customHeaders)
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  let serializedBody: BodyInit | undefined
  if (body !== undefined) {
    if (body instanceof FormData || typeof body === 'string' || body instanceof Blob || body instanceof URLSearchParams) {
      serializedBody = body
    } else {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
      }
      serializedBody = JSON.stringify(body)
    }
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers,
    body: serializedBody,
  })

  const payload = (await response.json().catch(() => null)) as Partial<ApiResponse<T>> | null

  if (!response.ok || (payload && typeof payload === 'object' && payload.success === false)) {
    const message =
      (payload && typeof payload === 'object' && typeof payload.message === 'string' && payload.message) ||
      response.statusText ||
      `Request failed with status ${response.status}`
    throw new ApiError(response.status, message, payload)
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data as T
  }

  return payload as T
}
