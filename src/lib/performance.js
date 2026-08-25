/* ==========================================================================
   ASTRO adaptive browser performance governor

   The glass stays rich on capable devices and automatically becomes cheaper on
   constrained ones. This is intentionally CSS-driven: React never rerenders
   when the tier changes; only data attributes and custom properties move.
   ========================================================================== */

import { useEffect } from "react"

const TIERS = ["lite", "balanced", "high"]
const rank = (tier) => TIERS.indexOf(tier)

function initialTier() {
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  const memory = Number(navigator.deviceMemory || 8)
  const cores = Number(navigator.hardwareConcurrency || 8)
  const connection = navigator.connection
  const slowNetwork =
    connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || "")

  if (reduced || memory <= 2 || cores <= 2 || slowNetwork) return "lite"
  if (memory <= 4 || cores <= 4 || connection?.effectiveType === "3g")
    return "balanced"
  return "high"
}

export function useAdaptivePerformance() {
  useEffect(() => {
    const root = document.documentElement
    let tier = initialTier()
    let raf = 0
    let frameRaf = 0
    let disposed = false
    let battery = null
    let longTaskObserver = null
    let longTasks = []

    const applyTier = (next, reason = "device") => {
      if (!TIERS.includes(next) || next === tier) return
      tier = next
      root.dataset.performance = next
      root.dataset.performanceReason = reason
    }

    root.dataset.performance = tier
    root.dataset.performanceReason = "device"

    const downgrade = (reason) => {
      const i = rank(tier)
      if (i > 0) applyTier(TIERS[i - 1], reason)
    }

    /* Dynamic Apple-style specular position. One rAF at most per pointer
       frame; touch devices skip this entirely. */
    const finePointer = window.matchMedia?.("(pointer: fine)").matches
    const move = (e) => {
      if (!finePointer || tier === "lite" || raf) return
      const x = Math.max(0, Math.min(100, (e.clientX / innerWidth) * 100))
      const y = Math.max(0, Math.min(100, (e.clientY / innerHeight) * 100))
      raf = requestAnimationFrame(() => {
        root.style.setProperty("--pointer-x", `${x.toFixed(2)}%`)
        root.style.setProperty("--pointer-y", `${y.toFixed(2)}%`)
        raf = 0
      })
    }
    window.addEventListener("pointermove", move, { passive: true })

    /* Measure actual rendering rather than trusting hardware labels. A short
       sample is enough to avoid keeping 26px blur on a browser missing frames. */
    let frames = 0
    let firstFrame = 0
    const sampleFrames = (time) => {
      if (disposed || document.hidden) return
      if (!firstFrame) firstFrame = time
      frames += 1
      if (time - firstFrame < 1800) {
        frameRaf = requestAnimationFrame(sampleFrames)
        return
      }
      const fps = (frames * 1000) / Math.max(1, time - firstFrame)
      if (fps < 42) downgrade("frame-rate")
      else if (fps < 53 && tier === "high") applyTier("balanced", "frame-rate")
    }
    frameRaf = requestAnimationFrame(sampleFrames)

    /* Long tasks are a stronger signal than nominal CPU count. Three 55ms+
       stalls in eight seconds lower one tier. */
    try {
      longTaskObserver = new PerformanceObserver((list) => {
        const now = performance.now()
        longTasks = longTasks.filter((t) => now - t < 8000)
        for (const entry of list.getEntries()) {
          if (entry.duration >= 55) longTasks.push(now)
        }
        if (longTasks.length >= 3) {
          downgrade("long-tasks")
          longTasks = []
        }
      })
      longTaskObserver.observe({ type: "longtask", buffered: true })
    } catch {
      /* PerformanceObserver/longtask is optional. */
    }

    const visibility = () => {
      root.dataset.appPaused = document.hidden ? "true" : "false"
    }
    document.addEventListener("visibilitychange", visibility)
    visibility()

    /* Battery saver: expensive refraction is unnecessary below 20% when not
       charging. The API is not available in every browser, so it is optional. */
    const checkBattery = () => {
      if (battery && !battery.charging && battery.level <= 0.2) downgrade("battery")
    }
    navigator.getBattery?.().then((value) => {
      if (disposed) return
      battery = value
      checkBattery()
      battery.addEventListener("levelchange", checkBattery)
      battery.addEventListener("chargingchange", checkBattery)
    })

    const connection = navigator.connection
    const checkConnection = () => {
      if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || ""))
        applyTier("lite", "network-saver")
    }
    connection?.addEventListener?.("change", checkConnection)

    return () => {
      disposed = true
      window.removeEventListener("pointermove", move)
      document.removeEventListener("visibilitychange", visibility)
      connection?.removeEventListener?.("change", checkConnection)
      battery?.removeEventListener?.("levelchange", checkBattery)
      battery?.removeEventListener?.("chargingchange", checkBattery)
      longTaskObserver?.disconnect()
      if (raf) cancelAnimationFrame(raf)
      if (frameRaf) cancelAnimationFrame(frameRaf)
    }
  }, [])
}

export default useAdaptivePerformance
