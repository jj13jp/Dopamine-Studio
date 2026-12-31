import { duration, projectSchema, type Layer, type Project } from "@dopamine-studio/schema"
import { cubicBezier, interpolate } from "motion"

export interface EffectPlayerOptions {
  target: HTMLElement
  effect: Project
  sound?: boolean
  reducedMotion?: boolean
  onProgress?: (ms: number) => void
  onComplete?: () => void
}

export interface EffectPlayer {
  play(): void
  cancel(): void
  dispose(): void
  seek(ms: number): void
}

type Motion = Extract<Layer, { type: "motion" }>
type Particles = Extract<Layer, { type: "particles" }>
type Sound = Extract<Layer, { type: "sound" }>
type Browser = Window & typeof globalThis
type Particle = { vx: number; vy: number; radius: number }

const easing = {
  linear: (progress: number) => progress,
  "ease-in": cubicBezier(0.42, 0, 1, 1),
  "ease-out": cubicBezier(0, 0, 0.58, 1),
  "ease-in-out": cubicBezier(0.42, 0, 0.58, 1),
} satisfies Record<Motion["config"]["easing"], (progress: number) => number>

function createMotionSampler(layer: Motion) {
  const { keyframes, easing: curve } = layer.config
  return interpolate(
    keyframes.map((_, index) => index / (keyframes.length - 1)),
    keyframes,
    { ease: easing[curve] },
  )
}

function createBurst({ count, directionDeg, seed, size, speed, spreadDeg }: Particles["config"]) {
  // A 32-bit LCG gives the same particle parameters for every playback and seek.
  let state = seed
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  return Array.from({ length: count }, () => {
    const angle = (directionDeg + (random() - 0.5) * spreadDeg) * (Math.PI / 180)
    const velocity = speed * (0.65 + 0.35 * random())
    return {
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      radius: (size * (0.55 + 0.45 * random())) / 2,
    }
  })
}

function sampleParticle({ vx, vy }: Particle, age: number, gravity: number) {
  return { x: vx * age, y: vy * age + 0.5 * gravity * age * age }
}

const star = Array.from({ length: 10 }, (_, point) => {
  const angle = (point * Math.PI) / 5 - Math.PI / 2
  const radius = point % 2 === 0 ? 1 : 0.45
  return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const
})

function drawParticle(
  context: CanvasRenderingContext2D,
  shape: Particles["config"]["shape"],
  x: number,
  y: number,
  radius: number,
) {
  if (shape === "square") {
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    return
  }
  context.beginPath()
  if (shape === "circle") context.arc(x, y, radius, 0, 2 * Math.PI)
  else {
    star.forEach(([dx, dy], point) => {
      if (point === 0) context.moveTo(x + dx * radius, y + dy * radius)
      else context.lineTo(x + dx * radius, y + dy * radius)
    })
    context.closePath()
  }
  context.fill()
}

type BurstFrame = {
  config: Particles["config"]
  age: number
  progress: number
  particles: Particle[]
}

function createParticleCanvas(target: HTMLElement, browser: Browser) {
  let canvas: HTMLCanvasElement | undefined
  let context: CanvasRenderingContext2D | null | undefined

  function clear() {
    canvas?.remove()
    canvas = undefined
    context = context === null ? null : undefined
  }

  function draw(bursts: BurstFrame[]) {
    if (!bursts.length) {
      clear()
      return
    }
    if (context === null) return
    if (!canvas) {
      const element = target.ownerDocument.createElement("canvas")
      element.setAttribute("aria-hidden", "true")
      element.style.cssText =
        "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483647"
      context = element.getContext("2d")
      if (!context) return
      canvas = element
      const parent = target.ownerDocument.body ?? target.ownerDocument.documentElement
      parent.append(canvas)
    }
    if (!context) return
    const width = Math.max(1, browser.innerWidth)
    const height = Math.max(1, browser.innerHeight)
    const density = Math.min(browser.devicePixelRatio || 1, 2, 4096 / width, 4096 / height)
    const pixelWidth = Math.max(1, Math.round(width * density))
    const pixelHeight = Math.max(1, Math.round(height * density))
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0)
    context.clearRect(0, 0, width, height)
    const bounds = target.getBoundingClientRect()
    const centerX = bounds.left + bounds.width / 2
    const centerY = bounds.top + bounds.height / 2
    for (const { config, age, progress, particles } of bursts) {
      context.fillStyle = config.color
      context.globalAlpha = 1 - progress
      for (const particle of particles) {
        const { x, y } = sampleParticle(particle, age, config.gravity)
        drawParticle(context, config.shape, centerX + x, centerY + y, particle.radius)
      }
    }
  }

  return { draw, clear }
}

function createStyleWriter(style: CSSStyleDeclaration) {
  const initial = new Map<string, { value: string; priority: string }>()
  return function set(property: string, value?: string) {
    const saved = initial.get(property)
    if (value === undefined) {
      if (!saved) return
      if (saved.value) style.setProperty(property, saved.value, saved.priority)
      else style.removeProperty(property)
      initial.delete(property)
    } else {
      const existingValue = style.getPropertyValue(property)
      const existingPriority = style.getPropertyPriority(property)
      if (!saved) {
        initial.set(property, {
          value: existingValue,
          priority: existingPriority,
        })
      }
      const priority = saved?.priority ?? existingPriority
      if (value !== existingValue || priority !== existingPriority) {
        style.setProperty(property, value, priority)
      }
    }
  }
}

function createCounterWriter(target: HTMLElement) {
  const counter = target.matches("[data-counter]") ? target : target.querySelector("[data-counter]")
  const text = Array.from(counter?.childNodes ?? []).find(
    (node): node is Text => node.nodeType === 3,
  )
  const original = text?.data ?? ""
  let generated: Text | undefined
  return function set(value?: number) {
    if (!counter) return
    if (value === undefined) {
      if (text && text.data !== original) text.data = original
      generated?.remove()
      generated = undefined
      return
    }
    if (text) {
      if (text.data !== String(value)) text.data = String(value)
    } else if (generated) generated.data = String(value)
    else {
      generated = counter.ownerDocument.createTextNode(String(value))
      counter.append(generated)
    }
  }
}

function createVisuals(target: HTMLElement, browser: Browser, layers: Layer[]) {
  const motion = new Map(
    layers
      .filter((layer) => layer.type === "motion")
      .map((layer) => [layer.id, createMotionSampler(layer)]),
  )
  const particles = new Map(
    layers
      .filter((layer) => layer.type === "particles")
      .map((layer) => [layer.id, createBurst(layer.config)]),
  )
  const canvas = createParticleCanvas(target, browser)
  const setStyle = createStyleWriter(target.style)
  const setCounter = createCounterWriter(target)
  const baseTransform = motion.size ? browser.getComputedStyle(target).transform : ""
  const baseShadow = layers.some((layer) => layer.type === "glow")
    ? browser.getComputedStyle(target).boxShadow
    : ""

  function render(ms: number, reduced: boolean) {
    const values: Partial<Record<Motion["config"]["property"], number>> = {}
    const bursts: BurstFrame[] = []
    let glow: string | undefined
    let count: number | undefined
    let finishedCount: number | undefined
    let finishedAt = -1
    for (const layer of layers) {
      const elapsed = ms - layer.startMs
      const end = layer.startMs + layer.durationMs
      if (layer.type === "counter" && end <= ms && end >= finishedAt) {
        finishedCount = layer.config.to
        finishedAt = end
      }
      if (elapsed < 0 || elapsed >= layer.durationMs) continue
      const progress = elapsed / layer.durationMs
      if (layer.type === "counter") {
        const { from, to } = layer.config
        count = reduced ? to : Math.round(from + (to - from) * progress)
      } else if (!reduced) {
        if (layer.type === "motion")
          values[layer.config.property] = motion.get(layer.id)?.(progress)
        if (layer.type === "particles") {
          const burst = particles.get(layer.id)
          if (burst)
            bursts.push({ config: layer.config, age: elapsed / 1000, progress, particles: burst })
        }
        if (layer.type === "glow") {
          const { color, blur, opacity } = layer.config
          const alpha = Math.round(Math.sin(progress * Math.PI) * opacity * 255)
          glow = `0 0 ${blur}px ${color}${alpha.toString(16).padStart(2, "0")}`
        }
      }
    }
    const { x, y, rotate, scale, opacity } = values
    const transforms = [
      x !== undefined || y !== undefined ? `translate(${x ?? 0}px, ${y ?? 0}px)` : "",
      rotate !== undefined ? `rotate(${rotate}deg)` : "",
      scale !== undefined ? `scale(${scale})` : "",
    ].filter(Boolean)
    if (transforms.length && baseTransform && baseTransform !== "none")
      transforms.unshift(baseTransform)
    if (glow && baseShadow && baseShadow !== "none") glow = `${baseShadow}, ${glow}`
    setStyle("transform", transforms.join(" ") || undefined)
    setStyle("opacity", opacity === undefined ? undefined : String(opacity))
    setStyle("box-shadow", glow)
    setCounter(count ?? finishedCount)
    canvas.draw(bursts)
  }

  function clear() {
    setStyle("transform")
    setStyle("opacity")
    setStyle("box-shadow")
    canvas.clear()
  }

  return { render, clear, resetCounter: () => setCounter() }
}

const maxAudioGain = 0.4
const audibleRuns = new WeakMap<Browser, () => void>()

function gainScaleFor(layers: Sound[]) {
  const peaks = layers.map(({ startMs }) =>
    layers.reduce((gain, layer) => {
      const age = startMs - layer.startMs
      return age >= 0 && age < layer.durationMs ? gain + layer.config.volume : gain
    }, 0),
  )
  return maxAudioGain / Math.max(maxAudioGain, ...peaks)
}

function scheduleSound(
  audio: AudioContext,
  layer: Sound,
  elapsed: number,
  gainScale: number,
  stops: Set<() => void>,
) {
  const localMs = elapsed - layer.startMs
  const remainingMs = layer.durationMs - Math.max(0, localMs)
  if (remainingMs <= 0) return
  const oscillator = audio.createOscillator()
  const envelope = audio.createGain()
  const start = audio.currentTime + Math.max(0, -localMs) / 1000
  const end = start + remainingMs / 1000
  // Short impacts need a quick onset. Let longer tones ring out more softly.
  const attack = start + Math.min(0.012, (end - start) * 0.045)
  const { wave, frequency, endFrequency, volume } = layer.config
  oscillator.type = wave
  const initialFrequency =
    frequency + ((endFrequency - frequency) * Math.max(0, localMs)) / layer.durationMs
  oscillator.frequency.setValueAtTime(initialFrequency, start)
  oscillator.frequency.linearRampToValueAtTime(endFrequency, end)
  envelope.gain.setValueAtTime(0, start)
  const peak = volume * gainScale
  envelope.gain.linearRampToValueAtTime(peak, attack)
  envelope.gain.linearRampToValueAtTime(peak * 0.36, attack + (end - attack) * 0.32)
  envelope.gain.linearRampToValueAtTime(peak * 0.09, attack + (end - attack) * 0.7)
  envelope.gain.linearRampToValueAtTime(0, end)
  oscillator.connect(envelope)
  envelope.connect(audio.destination)
  oscillator.onended = release
  oscillator.start(start)
  oscillator.stop(end)
  stops.add(stop)

  function release() {
    stops.delete(stop)
    oscillator.onended = null
    oscillator.disconnect()
    envelope.disconnect()
  }

  function stop() {
    oscillator.stop()
    release()
  }
}

type Run = { preview: boolean; render(ms: number): void; clear(): void; resetCounter(): void }

export function createEffectPlayer(options: EffectPlayerOptions): EffectPlayer {
  const { target } = options
  const document = target.ownerDocument
  const effect = projectSchema.parse(options.effect)
  const layers = effect.effects.filter((layer) => layer.enabled)
  const sounds = layers
    .filter((layer) => layer.type === "sound")
    .filter(({ config }) => config.volume > 0)
  const gainScale = gainScaleFor(sounds)
  const endMs = duration(effect)
  const browser = document.defaultView
  let audio: AudioContext | undefined
  let frame: number | undefined
  let current: Run | undefined
  let resetFinishedCounter: (() => void) | undefined
  let disposed = false

  const attached = () => target.isConnected && target.ownerDocument === document

  function cancel() {
    const run = current
    current = undefined
    if (frame !== undefined) browser?.cancelAnimationFrame(frame)
    frame = undefined
    run?.clear()
    run?.resetCounter()
    resetFinishedCounter?.()
    resetFinishedCounter = undefined
  }

  function begin(preview: boolean, started: number) {
    cancel()
    if (disposed || !browser || !attached()) return
    const visuals = createVisuals(target, browser, layers)
    const preference = browser.matchMedia?.("(prefers-reduced-motion: reduce)")
    const observer = new browser.MutationObserver(() => {
      if (!attached()) cancel()
    })
    const observation = { childList: true, subtree: true }
    observer.observe(document, observation)
    for (
      let root = target.getRootNode();
      root instanceof browser.ShadowRoot;
      root = root.host.getRootNode()
    ) {
      observer.observe(root, observation)
    }
    preference?.addEventListener("change", updatePreference)
    let stopSound: (() => void) | undefined
    let position = 0
    const run: Run = {
      preview,
      render(ms) {
        position = ms
        try {
          updatePreference()
          options.onProgress?.(ms)
        } catch (error) {
          if (current === run) cancel()
          throw error
        }
      },
      clear() {
        observer.disconnect()
        preference?.removeEventListener("change", updatePreference)
        stopSound?.()
        visuals.clear()
      },
      resetCounter: visuals.resetCounter,
    }
    current = run
    if (!preview && options.sound && browser.AudioContext && sounds.length) {
      stopSound = startSound(browser, started)
    }
    return run

    function updatePreference() {
      visuals.render(position, (options.reducedMotion ?? false) || (preference?.matches ?? false))
    }
  }

  function startSound(view: Browser, started: number) {
    const stops = new Set<() => void>()
    function stopAudio() {
      for (const stop of stops) stop()
      if (audibleRuns.get(view) === stopAudio) audibleRuns.delete(view)
    }
    try {
      audio ??= new view.AudioContext()
      const context = audio
      audibleRuns.get(view)?.()
      audibleRuns.set(view, stopAudio)
      const schedule = () => {
        if (audibleRuns.get(view) !== stopAudio || context.state !== "running") return
        const elapsed = view.performance.now() - started
        for (const layer of sounds) scheduleSound(context, layer, elapsed, gainScale, stops)
      }
      if (context.state === "running") schedule()
      else void context.resume().then(schedule).catch(stopAudio)
    } catch {
      // A missing or unavailable audio device must leave visual feedback usable.
      stopAudio()
    }
    return stopAudio
  }

  return {
    play() {
      if (!browser) return
      const view = browser
      const started = view.performance.now()
      const run = begin(false, started)
      if (!run) return

      const tick = (now: number) => {
        if (current !== run) return
        frame = undefined
        if (!attached()) {
          cancel()
          return
        }
        const position = Math.min(endMs, Math.max(0, now - started))
        run.render(position)
        if (current !== run) return
        if (position < endMs) frame = view.requestAnimationFrame(tick)
        else {
          current = undefined
          run.clear()
          resetFinishedCounter = run.resetCounter
          options.onComplete?.()
        }
      }
      tick(started)
    },
    seek(ms) {
      if (!Number.isFinite(ms)) return
      if (!attached()) {
        cancel()
        return
      }
      const run = current?.preview ? current : begin(true, 0)
      run?.render(Math.max(0, Math.min(endMs, ms)))
    },
    cancel,
    dispose() {
      disposed = true
      cancel()
      if (audio && audio.state !== "closed") void audio.close().catch(() => {})
      audio = undefined
    },
  }
}
