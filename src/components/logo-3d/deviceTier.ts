/**
 * Intelligent, invisible device performance & WebGL capability detection.
 * Follows an "Optimistic Default" strategy: Safari, Brave, and high-end systems
 * default to High Tier (3D) unless real-world frame drops or hardware constraints
 * prove the device is struggling.
 */

export type PerformanceTier = 'high' | 'low'
export type DeviceTier = PerformanceTier

let cachedTier: PerformanceTier | null = null
const listeners = new Set<(tier: PerformanceTier) => void>()

export function getDeviceTier(): DeviceTier {
  if (cachedTier !== null) {
    return cachedTier
  }

  try {
    // 1. Check Data Saver mode (user explicitly requested low data/power usage)
    type Connection = { saveData?: boolean }
    const browser = navigator as Navigator & {
      connection?: Connection
      mozConnection?: Connection
      webkitConnection?: Connection
    }
    const conn = browser.connection || browser.mozConnection || browser.webkitConnection
    if (conn && conn.saveData === true) {
      cachedTier = 'low'
      return 'low'
    }

    // 2. Check explicitly reported severe hardware constraints
    // (Only demote if hardware concurrency is <= 2 on a small mobile screen)
    const cores = navigator.hardwareConcurrency
    const isMobileScreen = typeof window !== 'undefined' && window.innerWidth < 640
    if (typeof cores === 'number' && cores <= 2 && isMobileScreen) {
      cachedTier = 'low'
      return 'low'
    }

    // 3. Optimistic Default: High Tier for everyone else (including Brave, Safari, Macs, PCs, Modern Phones)
    cachedTier = 'high'
    return 'high'
  } catch {
    cachedTier = 'high'
    return 'high'
  }
}

/**
 * Silently demotes session to Low Performance mode (2D vector).
 * Automatically notifies all active logo instances to release WebGL contexts.
 */
export function demoteToLowPerformance() {
  if (cachedTier === 'low') return
  cachedTier = 'low'
  listeners.forEach((listener) => {
    try {
      listener('low')
    } catch {
      // safe ignore
    }
  })
}

/**
 * Subscribe to runtime device tier changes.
 */
export function subscribeDeviceTier(callback: (tier: DeviceTier) => void): () => void {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

/**
 * Lightweight real-time frame monitor.
 * Measures actual frame duration (ms) in requestAnimationFrame.
 * If the device drops below ~28 FPS for 8 frames, it triggers onLag() and demotes the device tier.
 */
export function createPerformanceMonitor(onLag: () => void) {
  let lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
  let consecutiveSlowFrames = 0
  let isTerminated = false

  return {
    tick: () => {
      if (isTerminated) return
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const delta = now - lastTime
      lastTime = now

      // Delta > 36ms corresponds to < 28 FPS
      if (delta > 36) {
        consecutiveSlowFrames++
        if (consecutiveSlowFrames >= 8) {
          isTerminated = true
          demoteToLowPerformance()
          onLag()
        }
      } else {
        consecutiveSlowFrames = Math.max(0, consecutiveSlowFrames - 1)
      }
    },
    destroy: () => {
      isTerminated = true
    },
  }
}
