"use client"

import { useEffect, useRef, useState } from "react"

/** Mounts heavy children (charts) only when they approach the viewport. The box keeps its height, so nothing shifts. */
export function WhenVisible({ className, children }: { className: string; children: React.ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setShow(true)
        io.disconnect()
      }
    }, { rootMargin: "200px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={className} aria-busy={!show}>
      {show ? children : null}
    </div>
  )
}
