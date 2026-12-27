import { useEffect, useRef, useState } from 'react'
import {
  computeWushengLayout,
  drawWushengScene,
  phaseAt,
  type WushengLayout,
} from './scenes'
import './WuShengWuMie.css'

interface Runtime {
  layout: WushengLayout | null
  elapsed: number
  playing: boolean
}

type Status = 'idle' | 'playing' | 'paused'

const PHASE_COPY = [
  { kicker: '其一', caption: '树灭，材生。' },
  { kicker: '其二', caption: '材灭，桌生。' },
  { kicker: '其三', caption: '桌灭，柴生。' },
  { kicker: '其四', caption: '柴灭，饭生。' },
  { kicker: '其五', caption: '饭灭，人生。' },
  { kicker: '其六', caption: '人灭，土生。' },
  { kicker: '其七', caption: '土灭，树生。' },
  { kicker: '', caption: '……' },
] as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function WuShengWuMie() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const runtimeRef = useRef<Runtime | null>(null)
  if (runtimeRef.current === null) {
    runtimeRef.current = {
      layout: null,
      elapsed: 0,
      playing: !prefersReducedMotion(),
    }
  }

  const [status, setStatus] = useState<Status>(() =>
    prefersReducedMotion() ? 'idle' : 'playing',
  )
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const canvas = canvasRef.current
    const runtime = runtimeRef.current
    if (!canvas || !runtime) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    runtime.elapsed = 0
    setPhase(0)

    let lastWidth = 0
    let lastHeight = 0
    let lastDpr = 0
    let frameId = 0
    let previous = performance.now()
    let lastPhase = -1

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, rect.width)
      const height = Math.max(1, rect.height)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (
        Math.abs(width - lastWidth) < 0.5 &&
        Math.abs(height - lastHeight) < 0.5 &&
        Math.abs(dpr - lastDpr) < 0.01
      ) {
        return
      }
      lastWidth = width
      lastHeight = height
      lastDpr = dpr
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      runtime.layout = computeWushengLayout(width, height, dpr)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const delta = Math.min(now - previous, 64)
      previous = now
      if (runtime.playing) runtime.elapsed += delta

      const nextPhase = phaseAt(runtime.elapsed)
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase
        setPhase(nextPhase)
      }

      const layout = runtime.layout
      if (layout) drawWushengScene(context, layout, runtime.elapsed)
      frameId = window.requestAnimationFrame(frame)
    }

    frameId = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  function handleToggle() {
    const runtime = runtimeRef.current
    if (!runtime) return
    if (runtime.playing) {
      runtime.playing = false
      setStatus('paused')
      return
    }
    runtime.playing = true
    setStatus('playing')
  }

  function handleRestart() {
    const runtime = runtimeRef.current
    if (!runtime) return
    runtime.elapsed = 0
    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    setStatus(reduced ? 'idle' : 'playing')
    setPhase(0)
  }

  const runLabel =
    status === 'playing' ? '暂停' : status === 'paused' ? '继续' : '开始'
  const current = PHASE_COPY[phase]

  return (
    <section
      className="wusheng"
      data-phase={phase}
      data-status={status}
      aria-labelledby="wusheng-title"
    >
      <canvas
        ref={canvasRef}
        className="wusheng-canvas"
        role="img"
        aria-label="一棵树被伐成木材，木材做成桌子，桌子拆作柴，柴火烧熟一碗饭，饭被一位老人吃下，老人又归于土，土里长出一棵新的树。画面以朱砂圈相、以名印安名：树、材、桌、柴、饭、人、土，最后又回到树。"
      />

      <div className="wusheng-top">
        <header className="wusheng-heading">
          <p className="wusheng-eyebrow">
            <span className="wusheng-eyebrow-rule" aria-hidden="true" />
            缘起 · 第七图
          </p>
          <h1 id="wusheng-title">无生无灭</h1>
          <p className="wusheng-quote">
            一切众生于无生中，妄见生灭，
            <br />
            是故说名轮转生死。
          </p>
        </header>
      </div>

      <div className="wusheng-foot">
        <p className="wusheng-caption" aria-live="polite">
          {current.kicker ? (
            <span className="wusheng-caption-kicker">{current.kicker}</span>
          ) : null}
          {current.caption}
        </p>
        <div className="wusheng-actions">
          <p className="wusheng-hint">《圆觉经》</p>
          <button
            type="button"
            className="wusheng-button"
            onClick={handleToggle}
          >
            {runLabel}
          </button>
          <button
            type="button"
            className="wusheng-button"
            onClick={handleRestart}
          >
            重来
          </button>
        </div>
      </div>
    </section>
  )
}
