"use client"

import { useSyncExternalStore } from "react"

/** A URL search param as state: server snapshot is the fallback, updates use replaceState. */
const EVENT = "ql-url"
function subscribe(cb: () => void) {
  window.addEventListener("popstate", cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener("popstate", cb)
    window.removeEventListener(EVENT, cb)
  }
}
export function useUrlParam<T extends string>(name: string, fallback: T, allowed: readonly T[]): [T, (v: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      const v = new URLSearchParams(window.location.search).get(name) as T | null
      return v && allowed.includes(v) ? v : fallback
    },
    () => fallback,
  )
  const set = (v: T) => {
    const url = new URL(window.location.href)
    if (v === fallback) url.searchParams.delete(name)
    else url.searchParams.set(name, v)
    window.history.replaceState(null, "", url)
    window.dispatchEvent(new Event(EVENT))
  }
  return [value, set]
}
