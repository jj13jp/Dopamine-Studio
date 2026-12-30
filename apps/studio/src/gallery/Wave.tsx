import { useEffect, useRef } from "react"
// Sample a twisted ribbon in depth, with a sparse halo of free particles.
export function Wave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    function draw() {
      const ctx = canvas.getContext("2d")
      if (!ctx) return
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        dpr = Math.min(2, devicePixelRatio)
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.scale((w * dpr) / 800, (h * dpr) / 380)
      ctx.globalCompositeOperation = "lighter"
      let seed = 1234
      const rand = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
      }
      for (let i = 0; i < 260; i++) {
        const x = i / 260
        for (let j = 0; j < 85; j++) {
          const z = j / 85,
            edge = Math.abs(z - 0.5) * 2
          const a = x * 7.1 + z * 2.7
          const scatter = rand() ** 5 * edge * 120
          const X = x * 800 + scatter * (rand() - 0.5)
          const Y =
            202 +
            Math.sin(a - 1.4) * 75 +
            Math.sin(x * 5 + z * 4) * 39 +
            (z - 0.5) * 134 +
            scatter * (rand() - 0.5)
          const size = (0.44 + rand() * 0.76) * (1 + 0.35 * Math.sin(a))
          ctx.fillStyle = `hsla(${246 + z * 35},100%,${60 + rand() * 18}%,${(0.23 + rand() * 0.56) * (1 - edge * 0.58)})`
          ctx.beginPath()
          ctx.arc(X, Y, size, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      for (let i = 0; i < 730; i++) {
        const x = rand() * 800,
          y = rand() * 380,
          r = rand() ** 5 * 2 + 0.35
        ctx.fillStyle = `rgba(174,127,255,${rand() * 0.8})`
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])
  return <canvas ref={ref} className="wave" aria-hidden="true" />
}
