import { useEffect, useRef, useState } from 'react'
import {
  computeWudeLayout,
  drawWudeScene,
  phaseAt,
  wudeVerdictAt,
  type WudeLayout,
} from './scenes'
import './WuDeWuShi.css'

interface Runtime {
  layout: WudeLayout | null
  elapsed: number
  playing: boolean
}

type Status = 'idle' | 'playing' | 'paused'

type Verdict = '得' | '失'

const VERDICT_COPY = {
  得: '心里用虚线画了一个框；在框内，得名、得利、得一把壶，便都说成是我的。',
  失: '心里那个虚线框还在；失名、失利、失一把壶，出了框，便都说不是我的。',
} as const

const PHASES = [
  {
    kicker: '其一',
    caption: VERDICT_COPY.得,
  },
  {
    kicker: '其二',
    caption: VERDICT_COPY.失,
  },
  {
    kicker: '其三',
    caption: '若夫藏天下于天下，而不得所遁，是恒物之大情也。',
  },
  {
    kicker: '其四',
    caption: '圣人的框是天下；怎么移动，都在其中，无得无失。',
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
  const [verdict, setVerdict] = useState<Verdict>(() => wudeVerdictAt(0))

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
    let lastVerdict = wudeVerdictAt(0)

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

      const nextVerdict = wudeVerdictAt(runtime.elapsed, runtime.layout?.wide ?? false)
      if (nextVerdict !== lastVerdict) {
        lastVerdict = nextVerdict
        setVerdict(nextVerdict)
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
    setVerdict('得')
  }

  const runLabel =
    status === 'playing' ? '暂停' : status === 'paused' ? '继续' : '开始'
  const current = PHASES[phase]
  const caption =
    phase < 2 ? VERDICT_COPY[verdict] : current.caption

  return (
    <section
      ref={rootRef}
      className="wude"
      data-phase={phase}
      data-status={status}
      data-verdict={verdict}
      aria-labelledby="wude-title"
    >
      <canvas
        ref={canvasRef}
        className="wude-canvas"
        role="img"
        aria-label="米白纸色的夜湖上，一只紫砂壶在一个虚线小方框里。小框的起笔处悬着一枚留白圆形的「心」记，那是人心画出的得失之框，虚线表示得失并不实：壶在框内亮起「得」，移出框外就亮「失」。镜头退远，小框缩成纸色里的一格；它外面显出以整个天下为界的实线大框，壶始终在大框之内。此后壶仍在小框内外来回，得与失的印随它切换，但它从未出过天下。得名、得利、得一把壶，都是人心画出的虚线小框；圣人的框是天下，所以无得无失。"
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
          <span className="wude-verdict" aria-hidden="true">
            {verdict}
          </span>
          <span className="wude-caption-kicker">{current.kicker}</span>
          {caption}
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
