import {
  createEffectPlayer,
  type EffectPlayer,
  type EffectPlayerOptions,
} from "@dopamine-studio/runtime"
import type { Project } from "@dopamine-studio/schema"
import { useCallback, useLayoutEffect, useRef, type RefCallback } from "react"

type Options = Omit<EffectPlayerOptions, "effect" | "target">

export function useEffectPlayer<T extends HTMLElement = HTMLElement>(
  effect: Project,
  { sound, reducedMotion, onProgress, onComplete }: Options = {},
): { ref: RefCallback<T>; play(): void; cancel(): void; seek(ms: number): void } {
  const callbacks = useRef({ onProgress, onComplete })
  useLayoutEffect(() => {
    callbacks.current = { onProgress, onComplete }
  }, [onProgress, onComplete])

  const player = useRef<EffectPlayer | null>(null)
  const ref: RefCallback<T> = useCallback(
    (target) => {
      if (!target) return
      const instance = createEffectPlayer({
        target,
        effect,
        sound,
        reducedMotion,
        onProgress: (ms) => callbacks.current.onProgress?.(ms),
        onComplete: () => callbacks.current.onComplete?.(),
      })
      player.current = instance
      return () => {
        instance.dispose()
        if (player.current === instance) player.current = null
      }
    },
    [effect, sound, reducedMotion],
  )

  const play = useCallback(() => {
    player.current?.play()
  }, [])
  const cancel = useCallback(() => {
    player.current?.cancel()
  }, [])
  const seek = useCallback((ms: number) => {
    player.current?.seek(ms)
  }, [])
  return { ref, play, cancel, seek }
}
