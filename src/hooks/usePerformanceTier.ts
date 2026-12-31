import { useSyncExternalStore } from 'react'
import { getDeviceTier, subscribeDeviceTier, type PerformanceTier } from '../components/logo-3d/deviceTier'

export type { PerformanceTier }

export function usePerformanceTier(): PerformanceTier {
  return useSyncExternalStore(subscribeDeviceTier, getDeviceTier)
}
