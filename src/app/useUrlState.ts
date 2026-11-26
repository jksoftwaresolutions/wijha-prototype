import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * A piece of view state (a tab, a filter) kept in the query string, so a
 * reload or a shared link reopens the same view. The URL is untrusted input:
 * a value outside `allowed` falls back to the default.
 */
export function useUrlState<T extends string>(
  key: string,
  fallback: T,
  allowed?: readonly T[],
): [T, (value: T) => void] {
  const [params, setParams] = useSearchParams()
  const raw = params.get(key)
  const value = raw !== null && (!allowed || (allowed as readonly string[]).includes(raw)) ? (raw.slice(0, 60) as T) : fallback

  const setValue = useCallback(
    (next: T) => {
      setParams(
        (prev) => {
          const updated = new URLSearchParams(prev)
          if (next === fallback || next === '') updated.delete(key)
          else updated.set(key, next.slice(0, 60))
          return updated
        },
        { replace: true },
      )
    },
    [key, fallback, setParams],
  )

  return [value, setValue]
}
