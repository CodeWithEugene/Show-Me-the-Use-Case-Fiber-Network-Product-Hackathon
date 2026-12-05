'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from './api'

/** GET a path, optionally polling. Pass null to skip. */
export function useApi<T>(path: string | null, pollMs?: number) {
  const [data, setData] = useState<T | undefined>(undefined)
  const [error, setError] = useState<ApiError | undefined>(undefined)
  const current = useRef(path)
  current.current = path
  const reload = useCallback(async () => {
    if (!path) return
    try {
      const d = await api<T>(path)
      if (current.current === path) { setData(d); setError(undefined) }
    } catch (e) {
      if (current.current === path) setError(e as ApiError)
    }
  }, [path])
  useEffect(() => {
    void reload()
    if (!pollMs) return
    const t = setInterval(() => { if (document.visibilityState === 'visible') void reload() }, pollMs)
    return () => clearInterval(t)
  }, [reload, pollMs])
  return { data, error, loading: data === undefined && !error, reload, setData }
}

export const newKey = () => crypto.randomUUID()
