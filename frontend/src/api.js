import Cookies from 'js-cookie'

export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8000'

export const apiUrl = path => BASE_URL + path

export const getAccessToken = () =>
  sessionStorage.getItem('access')

export const getRefreshToken = () =>
  sessionStorage.getItem('refresh')

export function saveTokens({access, refresh}) {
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
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({refresh})
      }
    )

    // Do not restore an old session after logout.
    if (getRefreshToken() !== refresh) {
      return null
    }

    if (!response.ok) {
      clearTokens()
      return null
    }

    const data = await response.json()

    if (getRefreshToken() !== refresh) {
      return null
    }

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
          ? {Authorization: `Bearer ${token}`}
          : {})
      }
    })

  const token = getAccessToken()

  let response = await send(token)

  const isAuthEndpoint = [
    '/api/users/login/',
    '/api/users/register/',
    '/api/users/token/refresh/'
  ].includes(path.split('?')[0])

  if (
    response.status === 401 &&
    token &&
    !isAuthEndpoint
  ) {
    options.signal?.throwIfAborted()

    const currentToken = getAccessToken()

    const newToken =
      currentToken && currentToken !== token
        ? currentToken
        : currentToken
          ? await refreshAccessToken()
          : null

    options.signal?.throwIfAborted()

    if (newToken) {
      response = await send(newToken)
    } else if (!getAccessToken()) {
      window.location.replace('/login')
    }
  }

  return response
}

export async function request(
  path,
  method = 'GET',
  body,
  options = {}
) {
  const response = await apiFetch(path, {
    ...options,

    method,

    ...(body !== undefined
      ? {body: JSON.stringify(body)}
      : {})
  })

  const raw = [204, 205].includes(response.status)
    ? ''
    : await response.text()

  let data = null

  if (raw) {
    try {
      data = JSON.parse(raw)
    } catch {
      if (response.ok) {
        throw new Error(
          'The server returned an unexpected response.'
        )
      }
    }
  }

  if (!response.ok) {
    const details =
      data && typeof data === 'object'
        ? Object.entries(data)
            .map(([key, value]) =>
              `${key}: ${value}`
            )
            .join('; ')
        : ''

    throw new Error(
      data?.detail ||
      details ||
      `Request failed: ${response.status}`
    )
  }

  return data
}