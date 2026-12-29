import { useEffect, useRef, useState } from 'react'
import {
  PHASE_STARTS,
  REAL_PHASE_STARTS,
  computeBuJingLayout,
  drawBuJingScene,
  phaseAt,
  realSceneElapsed,
  type BuJingLayout,
} from './scenes'
import { drawBuJingRealScene } from './realScenes'
import './BuJingGuan.css'

interface Runtime {
  layout: BuJingLayout | null
  elapsed: number
  playing: boolean
}

type Status = 'idle' | 'playing' | 'paused'
type Variant = 'poetic' | 'real'

const PHASES = [
  {
    kicker: '其一 · 净相',
    caption: '一张薄皮，把身体装成一尊完好的像。',
  },
  {
    kicker: '其二 · 薄皮',
    caption: '皮肤下面，没有一颗叫「我」的珠子；只有发、毛、爪、齿、皮、肉、筋、骨、血……',
  },
  {
    kicker: '其三 · 流动',
    caption: '一呼一吸、一饭一水；身体不是仓库，是一间客舍。',
  },
  {
    kicker: '其四 · 九想',
    caption: '色褪，肉落，骨现。不是嫌它脏，是不再取它为常、为净。',
  },
  {
    kicker: '其五 · 不取',
    caption: '净相不取，不净相也不取；只是一具因缘身，还在呼吸。',
  },
] as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function variantFromHash(): Variant {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/')
  return parts[0] === 'bujingguan' && parts[1] === 'real' ? 'real' : 'poetic'
}

export default function BuJingGuan() {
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
  const [variant, setVariant] = useState<Variant>(() => variantFromHash())

  useEffect(() => {
    const handleHashChange = () => setVariant(variantFromHash())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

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
    setStatus(reduced ? 'idle' : 'playing')
    const drawScene =
      variant === 'real' ? drawBuJingRealScene : drawBuJingScene
    const starts = variant === 'real' ? REAL_PHASE_STARTS : PHASE_STARTS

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
      runtime.layout = computeBuJingLayout(width, height, dpr)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const delta = Math.min(now - previous, 64)
      previous = now
      if (runtime.playing) runtime.elapsed += delta

      const nextPhase = phaseAt(runtime.elapsed, starts)
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase
        setPhase(nextPhase)
      }

      const layout = runtime.layout
      if (layout) {
        const sceneElapsed =
          variant === 'real'
            ? realSceneElapsed(runtime.elapsed)
            : runtime.elapsed
        drawScene(context, layout, sceneElapsed)
      }
      frameId = window.requestAnimationFrame(frame)
    }

    frameId = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [variant])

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
  const canvasLabel =
    variant === 'real'
      ? '米白纸色上，一具写实的人形。皮肤转为透明，显出脑、肺、心、肝、胃、肠、肾与膀胱；空气、饮食、血与水在脏腑间流动。随后是九想：新死，青瘀，脓血，绛汁，虫食，筋缠，骨散，白骨，烧灰——身体变色、溃解、被虫蛀食，筋缠骨散，最后化为灰。这不是嫌恶身体，而是看见常、净、我的错觉，及净与不净两边都不取。'
      : '米白纸色上，一具安静、没有脸的人形。先是完整的薄皮；随后皮肤变透明，露出发、毛、爪、齿、皮、肉、血、骨等三十二身分的名字。呼吸与饮食从身中进出。时间加快，皮肉褪去，白骨现前，最后连白骨也淡去，只留一具淡淡的因缘身，仍在呼吸。不是嫌这具身体脏，而是不再把它当作常、净、我的。'

  return (
    <section
      className="bujing"
      data-phase={phase}
      data-status={status}
      data-variant={variant}
      aria-labelledby="bujing-title"
    >
      <canvas
        ref={canvasRef}
        className="bujing-canvas"
        role="img"
        aria-label={canvasLabel}
      />

      <div className="bujing-top">
        <header className="bujing-heading">
          <p className="bujing-eyebrow">
            <span className="bujing-eyebrow-rule" aria-hidden="true" />
            缘起 · 第八图
          </p>
          <h1 id="bujing-title">不净观</h1>
          <p className="bujing-quote">
            此身从足至顶，周匝薄皮，
            <br />
            种种不净充满其中。
          </p>
        </header>
      </div>

      <nav className="bujing-versions" aria-label="不净观的两个版本">
        <a
          className="bujing-version"
          href="#/bujingguan"
          aria-current={variant === 'poetic' ? 'page' : undefined}
        >
          写意
        </a>
        <span className="bujing-version-sep" aria-hidden="true">
          /
        </span>
        <a
          className="bujing-version"
          href="#/bujingguan/real"
          aria-current={variant === 'real' ? 'page' : undefined}
        >
          写实
        </a>
      </nav>

      <div className="bujing-foot">
        <p className="bujing-caption" aria-live="polite">
          <span className="bujing-caption-kicker">{current.kicker}</span>
          {current.caption}
        </p>
        <div className="bujing-actions">
          <p className="bujing-hint">《念处经》</p>
          <button
            type="button"
            className="bujing-button"
            onClick={handleToggle}
          >
            {runLabel}
          </button>
          <button
            type="button"
            className="bujing-button"
            onClick={handleRestart}
          >
            重来
          </button>
        </div>
      </div>
    </section>
  )
}
