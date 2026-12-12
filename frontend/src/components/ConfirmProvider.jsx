import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect
} from 'react'

import ConfirmDialog from './ConfirmDialog'

const ConfirmContext = createContext(null)

export function useConfirm() {
  const context = useContext(ConfirmContext)

  if (!context) {
    throw new Error(
      'useConfirm must be used inside ConfirmProvider'
    )
  }

  return context
}

export default function ConfirmProvider({children}) {
  const [dialog, setDialog] = useState(null)

  const resolver = useRef(null)

  const finish = useCallback(result => {
    const resolve = resolver.current

    resolver.current = null

    setDialog(null)

    resolve?.(result)
  }, [])

  const confirm = useCallback(options => {
    if (resolver.current) {
      return Promise.resolve(false)
    }

    return new Promise(resolve => {
      resolver.current = resolve

      setDialog(options)
    })
  }, [])

  useEffect(() => {
    return () => {
      resolver.current?.(false)
      resolver.current = null
    }
  }, [])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {dialog && (
        <ConfirmDialog
          {...dialog}
          onConfirm={() => finish(true)}
          onClose={() => finish(false)}
        />
      )}
    </ConfirmContext.Provider>
  )
}