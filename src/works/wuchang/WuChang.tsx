import { useEffect, useRef, useState } from 'react'
import {
  computeWuChangLayout,
  drawWuChangScene,
  phaseAtWuchang,
  WUCHANG_TOTAL_MS,
  type WuChangLayout,
} from './scenes'
import './WuChang.css'

interface Runtime {
  layout: WuChangLayout | null
  elapsed: number
  playing: boolean
}

type Status = 'idle' | 'running' | 'paused' | 'done'

const PHASES = [
  {
    kicker: '其一 · 山河',
    caption: '山在，河在。岸上还没有屋。',
  },
  {
    kicker: '其二 · 起屋',
    caption: '两个人来，砍木、和泥，在河边起了第一间屋。',
  },
  {
    kicker: '其三 · 添丁',
    caption: '孩子出生。屋添一间，人添一口。',
  },
  {
    kicker: '其四 · 成家',
    caption: '孩子长大，成了家；河这边又起一间新屋。',
  },
  {
    kicker: '其五 · 人老',
    caption: '上一代人老了，不在了。旧屋空了，门上的红纸褪了。',
  },
  {
    kicker: '其六 · 屋倒',
    caption: '没人住的屋，梁先塌，墙倒回土里。',
  },
  {
    kicker: '其七 · 新炊',
    caption: '新屋前，孩子也长大了。炊烟又起，像从前一样——却已不是从前那一户。',
  },
] as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function WuChang() {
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
    prefersReducedMotion() ? 'idle' : 'running',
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
    setStatus(reduced ? 'idle' : 'running')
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
      runtime.layout = computeWuChangLayout(width, height, dpr)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const delta = Math.min(now - previous, 64)
      previous = now

      if (runtime.playing) {
        runtime.elapsed = Math.min(WUCHANG_TOTAL_MS, runtime.elapsed + delta)
        if (runtime.elapsed >= WUCHANG_TOTAL_MS) {
          runtime.playing = false
          setStatus((current) => (current === 'done' ? current : 'done'))
        }
      }

      const nextPhase = phaseAtWuchang(runtime.elapsed)
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase
        setPhase(nextPhase)
      }

      const layout = runtime.layout
      if (layout) drawWuChangScene(context, layout, runtime.elapsed)
      frameId = window.requestAnimationFrame(frame)
    }

    frameId = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  function handleRun() {
    const runtime = runtimeRef.current
    if (!runtime || status === 'done') return
    if (status === 'running') {
      runtime.playing = false
      setStatus('paused')
      return
    }
    runtime.playing = true
    setStatus('running')
  }

  function handleRestart() {
    const runtime = runtimeRef.current
    if (!runtime) return
    runtime.elapsed = 0
    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    setStatus(reduced ? 'idle' : 'running')
    setPhase(0)
  }

  const runLabel =
    status === 'running'
      ? '暂停'
      : status === 'done'
        ? '已看完'
        : status === 'paused'
          ? '继续'
          : '开始'
  const current = PHASES[phase]

  return (
    <section
      className="wuchang"
      data-status={status}
      data-phase={phase}
      aria-labelledby="wuchang-title"
    >
      <canvas
        ref={canvasRef}
        className="wuchang-canvas"
        role="img"
        aria-label="纸色上的一处河湾：远山、河水，日与月在天空轮转。两个人来到岸边，起了一间屋；孩子出生、长大、成家，河这边又起一间新屋。上一代人老去，旧屋空了、塌了；新屋前，孩子又长大了。炊烟起落，山河也在慢慢改变。"
      />

      <div className="wuchang-top">
        <header className="wuchang-heading">
          <p className="wuchang-eyebrow">
            <span className="wuchang-eyebrow-rule" aria-hidden="true" />
            缘起 · 第五图
          </p>
          <h1 id="wuchang-title">无常观</h1>
          <p className="wuchang-quote">
            一切有为法，如梦幻泡影，
            <br />
            如露亦如电，应作如是观。
          </p>
        </header>
      </div>

      <div className="wuchang-foot">
        <p className="wuchang-caption" aria-live="polite">
          <span className="wuchang-caption-kicker">{current.kicker}</span>
          {current.caption}
        </p>
        <div className="wuchang-actions">
          <p className="wuchang-hint">一段山河，几户人家。</p>
          <button
            type="button"
            className="wuchang-button"
            onClick={handleRun}
            disabled={status === 'done'}
          >
            {runLabel}
          </button>
          <button
            type="button"
            className="wuchang-button"
            onClick={handleRestart}
          >
            重来
          </button>
        </div>
      </div>
    </section>
  )
}
