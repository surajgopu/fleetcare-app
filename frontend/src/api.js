import Cookies from 'js-cookie'

export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export const apiUrl = path => BASE_URL + path

export const getAccessToken = () =>
  sessionStorage.getItem('access')

export const getRefreshToken = () =>
  sessionStorage.getItem('refresh')

export function saveTokens({ access, refresh }) {
  sessionStorage.setItem('access', access)

  if (refresh) {
    sessionStorage.setItem('refresh', refresh)
  }

  Cookies.remove('access')
  Cookies.remove('refresh')
}

export function clearTokens() {
  sessionStorage.removeItem('access')
  sessionStorage.removeItem('refresh')

  Cookies.remove('access')
  Cookies.remove('refresh')
}

let refreshPromise = null

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const refresh = getRefreshToken()

    if (!refresh) {
      clearTokens()
      return null
    }

    const response = await fetch(
      apiUrl('/api/users/token/refresh/'),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh }),
      }
    )

    if (!response.ok) {
      clearTokens()
      return null
    }

    const data = await response.json()
    saveTokens(data)

    return data.access
  })()

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

export async function apiFetch(path, options = {}) {
  const send = token =>
    fetch(apiUrl(path), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      },
    })

  const token = getAccessToken()
  let response = await send(token)

  const isAuthEndpoint = [
    '/api/users/login/',
    '/api/users/register/',
    '/api/users/token/refresh/',
  ].includes(path)

  if (
    response.status === 401 &&
    token &&
    !isAuthEndpoint
  ) {
    const newToken = await refreshAccessToken()

    if (newToken) {
      response = await send(newToken)
    } else {
      window.location.replace('/login')
    }
  }

  return response
}

export async function request(
  path,
  method = 'GET',
  body
) {
  const response = await apiFetch(path, {
    method,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  })

  const data = [204, 205].includes(response.status)
    ? null
    : await response.json()

  if (!response.ok) {
    throw new Error(
      data?.detail ||
        Object.entries(data || {})
          .map(([key, value]) => `${key}: ${value}`)
          .join('; ') ||
        `Request failed: ${response.status}`
    )
  }

  return data
}