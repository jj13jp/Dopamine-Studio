// @vitest-environment jsdom
import { createEffectPlayer } from '@dopamine-studio/runtime'
import type { Layer, Project } from '@dopamine-studio/schema'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const motionLayer = {
  id: 'scale',
  name: 'Scale',
  type: 'motion',
  enabled: true,
  startMs: 100,
  durationMs: 400,
  config: { property: 'scale', keyframes: [1, 2], easing: 'linear' },
} satisfies Layer

function project(...effects: Layer[]): Project {
  return { schemaVersion: 1, id: 'test', name: 'Test', trigger: 'click', effects }
}

let now: number
let nextFrame: number
let frames: Map<number, FrameRequestCallback>
let target: HTMLButtonElement

beforeEach(() => {
  now = 0
  nextFrame = 0
  frames = new Map()
  vi.spyOn(window.performance, 'now').mockImplementation(() => now)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(++nextFrame, callback)
    return nextFrame
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id)
  })
  target = document.createElement('button')
  document.body.append(target)
})

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

function advance(ms: number) {
  now = ms
  const pending = [...frames.values()]
  frames.clear()
  for (const callback of pending) callback(ms)
}

describe('effect player', () => {
  it('plays synchronized tracks, reports progress and restores the target on completion', () => {
    target.style.transform = 'rotate(15deg)'
    const onProgress = vi.fn()
    const onComplete = vi.fn()
    const player = createEffectPlayer({
      target,
      effect: project(motionLayer),
      onProgress,
      onComplete,
    })
    player.play()
    advance(50)
    expect(target.style.transform).toBe('rotate(15deg)')
    advance(300)
    expect(target.style.transform).toContain('scale(1.5)')
    expect(onProgress).toHaveBeenLastCalledWith(300)
    advance(700)
    expect(onProgress).toHaveBeenLastCalledWith(500)
    expect(onComplete).toHaveBeenCalledOnce()
    expect(target.style.transform).toBe('rotate(15deg)')
    expect(frames.size).toBe(0)
  })

  it('seeks visually, gives later active layers priority and cancels the still frame', () => {
    const alternate: Layer = {
      ...motionLayer,
      id: 'alternate',
      startMs: 200,
      durationMs: 200,
      config: { ...motionLayer.config, keyframes: [2, 3] },
    }
    const player = createEffectPlayer({ target, effect: project(motionLayer, alternate) })
    player.seek(300)
    expect(target.style.transform).toContain('scale(2.5)')
    player.seek(150)
    expect(target.style.transform).toContain('scale(1.125)')
    expect(frames.size).toBe(0)
    player.cancel()
    expect(target.style.transform).toBe('')
  })

  it('restarts on repeat, removes pending frames on removal and cannot play after disposal', async () => {
    const player = createEffectPlayer({ target, effect: project(motionLayer) })
    player.play()
    advance(300)
    expect(target.style.transform).toContain('scale(1.5)')
    player.play()
    expect(target.style.transform).toBe('')
    expect(frames.size).toBe(1)
    target.remove()
    await Promise.resolve()
    expect(frames.size).toBe(0)
    document.body.append(target)
    player.dispose()
    player.play()
    expect(frames.size).toBe(0)
  })

  it('keeps counter feedback and skips visual motion when reduced motion is enabled', () => {
    target.innerHTML = '<span data-counter>0</span>'
    const counter: Layer = {
      id: 'counter',
      name: 'Counter',
      type: 'counter',
      enabled: true,
      startMs: 0,
      durationMs: 500,
      config: { from: 0, to: 10 },
    }
    const player = createEffectPlayer({
      target,
      effect: project(motionLayer, counter),
      reducedMotion: true,
    })
    player.seek(250)
    expect(target.style.transform).toBe('')
    expect(target.textContent).toBe('10')
    player.cancel()
    expect(target.textContent).toBe('0')
  })

  it('retains the completed counter value without retaining an animation frame', () => {
    target.innerHTML = '<span data-counter>Original</span>'
    const counter: Layer = {
      id: 'counter',
      name: 'Counter',
      type: 'counter',
      enabled: true,
      startMs: 0,
      durationMs: 100,
      config: { from: 1000, to: -1000 },
    }
    const disabled = { ...motionLayer, enabled: false }
    const player = createEffectPlayer({ target, effect: project(counter, disabled) })
    player.play()
    expect(target.textContent).toBe('1000')
    advance(25)
    expect(target.textContent).toBe('500')
    advance(100)
    expect(target.textContent).toBe('-1000')
    expect(frames.size).toBe(0)
    player.dispose()
    expect(target.textContent).toBe('Original')
  })
})
