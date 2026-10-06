import { useState, useEffect } from 'react'
import { getDeviceTier, subscribeDeviceTier, type PerformanceTier } from '../components/logo-3d/deviceTier'

export type { PerformanceTier }

export function usePerformanceTier(): PerformanceTier {
  const [tier, setTier] = useState<PerformanceTier>(() => getDeviceTier())

  useEffect(() => {
    setTier(getDeviceTier())
    return subscribeDeviceTier((newTier) => {
      setTier(newTier)
    })
  }, [])

  return tier
}
