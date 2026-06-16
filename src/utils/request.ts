const BASE_URL = '/api'

interface RequestOptions {
  method?: string
  headers?: Record<string, string>
  body?: unknown
}

interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

function getToken(): string | null {
  return localStorage.getItem('token')
}

async function request<T = unknown>(url: string, options: RequestOptions = {}): Promise<ApiResponse<T>> {
  const { method = 'GET', headers = {}, body } = options

  const config: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  }

  const token = getToken()
  if (token) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    }
  }

  if (body && method !== 'GET') {
    config.body = JSON.stringify(body)
  }

  const response = await fetch(`${BASE_URL}${url}`, config)
  const responseJson = await response.json()

  if (response.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/login'
    throw new Error('未授权，请重新登录')
  }

  if (!response.ok) {
    throw new Error(`请求失败: ${response.status}`)
  }

  if (responseJson.code !== 0) {
    throw new Error(responseJson.message || '请求失败')
  }

  return responseJson
}

export function get<T = unknown>(url: string): Promise<ApiResponse<T>> {
  return request<T>(url)
}

export function post<T = unknown>(url: string, body?: unknown): Promise<ApiResponse<T>> {
  return request<T>(url, { method: 'POST', body })
}

export function put<T = unknown>(url: string, body?: unknown): Promise<ApiResponse<T>> {
  return request<T>(url, { method: 'PUT', body })
}

export function del<T = unknown>(url: string): Promise<ApiResponse<T>> {
  return request<T>(url, { method: 'DELETE' })
}

export default request
