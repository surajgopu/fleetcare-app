import {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import {request} from '../api'

export default function useData(
  path,
  pollInterval = 0
) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [refreshError, setRefreshError] = useState('')

  const refreshRef = useRef(null)

  const retry = useCallback(() => {
    refreshRef.current?.()
  }, [])

  useEffect(() => {
    let live = true
    let timer = null
    let controller = null
    let hasData = false

    setData(null)
    setError('')
    setRefreshError('')
    setLastUpdated(null)
    setIsRefreshing(false)

    refreshRef.current = null

    if (!path) return

    function clearTimer() {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }

    function scheduleNext() {
      clearTimer()

      if (
        live &&
        pollInterval > 0 &&
        !document.hidden
      ) {
        timer = setTimeout(() => {
          fetchData()
        }, pollInterval)
      }
    }

    async function fetchData(force = false) {
      if (!live) return

      if (document.hidden && !force) return

      clearTimer()

      if (controller) {
        if (!force) return

        controller.abort()
      }

      const currentController =
        new AbortController()

      controller = currentController

      setIsRefreshing(true)

      try {
        const result = await request(
          path,
          'GET',
          undefined,
          {
            signal: currentController.signal
          }
        )

        if (
          !live ||
          currentController.signal.aborted ||
          controller !== currentController
        ) {
          return
        }

        setData(result)
        setError('')
        setRefreshError('')
        setLastUpdated(new Date())

        hasData = true

      } catch (e) {
        if (
          !live ||
          currentController.signal.aborted ||
          controller !== currentController ||
          e.name === 'AbortError'
        ) {
          return
        }

        if (hasData) {
          setRefreshError(e.message)
        } else {
          setError(e.message)
        }

      } finally {
        if (
          live &&
          controller === currentController
        ) {
          controller = null

          setIsRefreshing(false)

          scheduleNext()
        }
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        clearTimer()
      } else {
        fetchData()
      }
    }

    refreshRef.current = () => fetchData(true)

    // Always perform the initial request.
    fetchData(true)

    if (pollInterval > 0) {
      document.addEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }

    return () => {
      live = false

      clearTimer()

      controller?.abort()

      refreshRef.current = null

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )
    }

  }, [path, pollInterval])

  return {
    data,
    error,
    isRefreshing,
    lastUpdated,
    refreshError,
    retry
  }
}