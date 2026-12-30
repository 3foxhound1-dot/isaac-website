import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AuroraLoader } from './AuroraLoader'

export interface LoadingContextValue {
  isLoading: boolean
  label: string
  beginTask: (label?: string, options?: { immediate?: boolean }) => () => void
  trackTask: <T>(
    promise: Promise<T>,
    label?: string,
    options?: { immediate?: boolean },
  ) => Promise<T>
}

export interface LoadingProviderProps {
  children: ReactNode
  forceVisible?: boolean
  forceLabel?: string
  onForceExited?: () => void
}

export interface AuroraSuspenseFallbackProps {
  label?: string
}

interface LoadingTask {
  id: number
  label: string
  immediate: boolean
}

const DEFAULT_LABEL = 'Loading'
const SHOW_DELAY_MS = 180
const MIN_DISPLAY_MS = 450

const LoadingContext = createContext<LoadingContextValue | null>(null)

export function LoadingProvider({
  children,
  forceVisible = false,
  forceLabel,
  onForceExited,
}: LoadingProviderProps) {
  const [taskVisible, setTaskVisible] = useState(false)
  const [taskLabel, setTaskLabel] = useState(DEFAULT_LABEL)
  const [taskImmediate, setTaskImmediate] = useState(false)

  const tasksRef = useRef<LoadingTask[]>([])
  const nextIdRef = useRef(1)
  const taskVisibleRef = useRef(false)
  const shownAtRef = useRef<number | null>(null)
  const holdMinDisplayRef = useRef(false)
  const showTimerRef = useRef<number | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const pendingForceExitRef = useRef(forceVisible)
  const onForceExitedRef = useRef(onForceExited)

  useEffect(() => {
    onForceExitedRef.current = onForceExited
  }, [onForceExited])

  useEffect(() => {
    if (forceVisible) {
      pendingForceExitRef.current = true
    }
  }, [forceVisible])

  const clearTimers = useCallback(() => {
    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current)
      showTimerRef.current = null
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  useEffect(() => clearTimers, [clearTimers])

  const reconcile = useCallback(() => {
    const tasks = tasksRef.current

    if (tasks.length > 0) {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current)
        hideTimerRef.current = null
      }

      const activeTask = tasks[tasks.length - 1]
      const hasImmediate = tasks.some((task) => task.immediate)
      const hasNonImmediate = tasks.some((task) => !task.immediate)

      setTaskLabel(activeTask.label)
      setTaskImmediate(hasImmediate)

      if (taskVisibleRef.current) {
        if (hasNonImmediate) {
          holdMinDisplayRef.current = true
        }
        return
      }

      if (hasImmediate) {
        if (showTimerRef.current !== null) {
          window.clearTimeout(showTimerRef.current)
          showTimerRef.current = null
        }
        taskVisibleRef.current = true
        shownAtRef.current = Date.now()
        holdMinDisplayRef.current = hasNonImmediate
        setTaskVisible(true)
        return
      }

      if (showTimerRef.current === null) {
        showTimerRef.current = window.setTimeout(() => {
          showTimerRef.current = null
          if (tasksRef.current.length === 0) return
          const latestTask = tasksRef.current[tasksRef.current.length - 1]
          taskVisibleRef.current = true
          shownAtRef.current = Date.now()
          holdMinDisplayRef.current = tasksRef.current.some((task) => !task.immediate)
          setTaskLabel(latestTask.label)
          setTaskImmediate(tasksRef.current.some((task) => task.immediate))
          setTaskVisible(true)
        }, SHOW_DELAY_MS)
      }
      return
    }

    if (showTimerRef.current !== null) {
      window.clearTimeout(showTimerRef.current)
      showTimerRef.current = null
    }

    if (!taskVisibleRef.current) {
      shownAtRef.current = null
      holdMinDisplayRef.current = false
      setTaskImmediate(false)
      return
    }

    const elapsed = shownAtRef.current === null ? MIN_DISPLAY_MS : Date.now() - shownAtRef.current
    const remaining = holdMinDisplayRef.current ? MIN_DISPLAY_MS - elapsed : 0

    if (remaining > 0) {
      if (hideTimerRef.current === null) {
        hideTimerRef.current = window.setTimeout(() => {
          hideTimerRef.current = null
          if (tasksRef.current.length > 0) return
          taskVisibleRef.current = false
          shownAtRef.current = null
          holdMinDisplayRef.current = false
          setTaskVisible(false)
          setTaskImmediate(false)
        }, remaining)
      }
      return
    }

    taskVisibleRef.current = false
    shownAtRef.current = null
    holdMinDisplayRef.current = false
    setTaskVisible(false)
    setTaskImmediate(false)
  }, [])

  const beginTask = useCallback(
    (label?: string, options?: { immediate?: boolean }) => {
      const id = nextIdRef.current++
      const normalizedLabel =
        typeof label === 'string' && label.trim().length > 0 ? label : DEFAULT_LABEL
      const entry: LoadingTask = {
        id,
        label: normalizedLabel,
        immediate: Boolean(options?.immediate),
      }

      tasksRef.current = [...tasksRef.current, entry]
      reconcile()

      let released = false
      return () => {
        if (released) return
        released = true
        const idx = tasksRef.current.findIndex((task) => task.id === id)
        if (idx === -1) return
        tasksRef.current = [
          ...tasksRef.current.slice(0, idx),
          ...tasksRef.current.slice(idx + 1),
        ]
        reconcile()
      }
    },
    [reconcile],
  )

  const trackTask = useCallback(
    async <T,>(
      promise: Promise<T>,
      label?: string,
      options?: { immediate?: boolean },
    ): Promise<T> => {
      const endTask = beginTask(label, options)
      try {
        return await promise
      } finally {
        endTask()
      }
    },
    [beginTask],
  )

  const overlayVisible = Boolean(forceVisible) || taskVisible
  const overlayLabel = forceVisible ? (forceLabel ?? DEFAULT_LABEL) : taskLabel
  const overlayImmediate = Boolean(forceVisible) || taskImmediate

  const handleOverlayExited = useCallback(() => {
    if (pendingForceExitRef.current) {
      pendingForceExitRef.current = false
      onForceExitedRef.current?.()
    }
  }, [])

  const value = useMemo<LoadingContextValue>(
    () => ({
      isLoading: overlayVisible,
      label: overlayLabel,
      beginTask,
      trackTask,
    }),
    [overlayVisible, overlayLabel, beginTask, trackTask],
  )

  return (
    <LoadingContext.Provider value={value}>
      {children}
      <AuroraLoader
        visible={overlayVisible}
        label={overlayLabel}
        immediate={overlayImmediate}
        onExited={handleOverlayExited}
      />
    </LoadingContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuroraLoader(): LoadingContextValue {
  const context = useContext(LoadingContext)
  if (!context) {
    throw new Error('useAuroraLoader must be used within a LoadingProvider')
  }
  return context
}

export function AuroraSuspenseFallback({ label }: AuroraSuspenseFallbackProps) {
  const { beginTask } = useAuroraLoader()

  useEffect(() => {
    const endTask = beginTask(label, { immediate: true })
    return endTask
  }, [beginTask, label])

  return null
}
