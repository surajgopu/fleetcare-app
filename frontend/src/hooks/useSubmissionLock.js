import {useRef, useCallback} from 'react'

export default function useSubmissionLock() {
  const locked = useRef(false)

  const acquire = useCallback(() => {
    if (locked.current) {
      return false
    }

    locked.current = true

    return true
  }, [])

  const release = useCallback(() => {
    locked.current = false
  }, [])

  return {acquire, release}
}