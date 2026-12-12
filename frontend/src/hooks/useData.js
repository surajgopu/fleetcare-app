import {useState, useEffect} from 'react'
import {request} from '../api'

export default function useData(path, pollInterval = 0) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [refreshError, setRefreshError] = useState('')

  useEffect(() => {
    let live = true
    let timer = null
    let hasData = false

    setData(null)
    setError('')
    setRefreshError('')
    setLastUpdated(null)
    setIsRefreshing(false)

    if (!path) return

    async function fetchData() {
      if (!live) return

      setIsRefreshing(true)

      try {
        const result = await request(path)

        if (!live) return

        setData(result)
        setError('')
        setRefreshError('')
        setLastUpdated(new Date())

        hasData = true

      } catch (e) {
        if (!live) return

        if (hasData) {
          setRefreshError(e.message)
        } else {
          setError(e.message)
        }

      } finally {
        if (live) {
          setIsRefreshing(false)

          if (pollInterval > 0) {
            timer = setTimeout(fetchData, pollInterval)
          }
        }
      }
    }

    fetchData()

    return () => {
      live = false

      if (timer !== null) {
        clearTimeout(timer)
      }
    }

  }, [path, version, pollInterval])

  return {
    data,
    error,
    isRefreshing,
    lastUpdated,
    refreshError,
    retry: () => setVersion(v => v + 1)
  }
}