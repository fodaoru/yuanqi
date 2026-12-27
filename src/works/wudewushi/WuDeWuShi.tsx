import { useEffect, useRef, useState } from 'react'
import {
  computeWudeLayout,
  drawWudeScene,
  phaseAt,
  type WudeLayout,
} from './scenes'
import './WuDeWuShi.css'

interface Runtime {
  layout: WudeLayout | null
  elapsed: number
  playing: boolean
}

type Status = 'idle' | 'playing' | 'paused'

const PHASES = [
  {
    kicker: '其一',
    caption: '藏舟于壑，藏山于泽，谓之固矣。',
  },
  {
    kicker: '其二',
    caption: '夜半有力者负之而走，昧者不知也。',
  },
  {
    kicker: '其三',
    caption: '若夫藏天下于天下，而不得所遁，是恒物之大情也。',
  },
  {
    kicker: '其四',
    caption: '故圣人将游于物之所不得遁而皆存。',
  },
] as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function WuDeWuShi() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLElement>(null)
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
      runtime.layout = computeWudeLayout(width, height, dpr)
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
      if (layout) drawWudeScene(context, layout, runtime.elapsed)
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
  const current = PHASES[phase]

  return (
    <section
      ref={rootRef}
      className="wude"
      data-phase={phase}
      data-status={status}
      aria-labelledby="wude-title"
    >
      <canvas
        ref={canvasRef}
        className="wude-canvas"
        role="img"
        aria-label="深夜里，两扇圆窗：一扇里，舟藏于壑；一扇里，山藏于泽。夜半，一道大浪把整条谷和整片泽负重而去。镜头退开，才发现谷与泽只是更大天地里的一角；天下没有边框，船、山、月、水都在。最后，一个戴斗笠的人独自撑船，缓缓游向湖心。"
      />

      <div className="wude-top">
        <header className="wude-heading">
          <p className="wude-eyebrow">
            <span className="wude-eyebrow-rule" aria-hidden="true" />
            缘起 · 第六图
          </p>
          <h1 id="wude-title">无得无失</h1>
          <p className="wude-quote">
            若夫藏天下于天下，而不得所遁，
            <br />
            是恒物之大情也。
          </p>
        </header>
      </div>

      <div className="wude-foot">
        <p className="wude-caption" aria-live="polite">
          <span className="wude-caption-kicker">{current.kicker}</span>
          {current.caption}
        </p>
        <div className="wude-actions">
          <p className="wude-hint">《庄子·大宗师》</p>
          <button
            type="button"
            className="wude-button"
            onClick={handleToggle}
          >
            {runLabel}
          </button>
          <button
            type="button"
            className="wude-button"
            onClick={handleRestart}
          >
            重来
          </button>
        </div>
      </div>
    </section>
  )
}
