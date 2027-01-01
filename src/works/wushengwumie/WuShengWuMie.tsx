import { useEffect, useRef, useState } from 'react'
import {
  computeWushengLayout,
  drawWushengScene,
  phaseAt,
  type WushengLayout,
} from './scenes'
import {
  computeV2Layout,
  drawV2Scene,
  v2NameAt,
  v2PhaseAt,
  type V2Layout,
} from './v2Scenes'
import {
  computeV3Layout,
  drawV3Scene,
  v3ConceptAt,
  type V3ConceptKind,
  type V3Layout,
} from './v3Scenes'
import './WuShengWuMie.css'

interface Runtime {
  layout: WushengLayout | V2Layout | V3Layout | null
  elapsed: number
  playing: boolean
}

type Status = 'idle' | 'playing' | 'paused'
type Variant = 'v1' | 'v2' | 'v3'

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

const V2_PHASE_COPY = [
  { kicker: '其一', caption: '树灭，材生。' },
  { kicker: '其二', caption: '材灭，桌生。' },
  { kicker: '其三', caption: '桌灭，柴生。' },
  { kicker: '其四', caption: '柴灭，饭生。' },
  { kicker: '其五', caption: '饭灭，人生。' },
  { kicker: '其六', caption: '人灭，土生。' },
  { kicker: '其七', caption: '土灭，树生。' },
  { kicker: '其八', caption: '轮转不已；于中实无一生，亦无一灭。' },
] as const

const V3_PHASE_COPY = [
  { kicker: '其一', caption: '树灭，材生。' },
  { kicker: '其二', caption: '材灭，桌生。' },
  { kicker: '其三', caption: '桌灭，柴生。' },
  { kicker: '其四', caption: '柴灭，饭生。' },
  { kicker: '其五', caption: '饭灭，人生。' },
  { kicker: '其六', caption: '人灭，土生。' },
  { kicker: '其七', caption: '土灭，树生。' },
  { kicker: '其八', caption: '眼后那些生灭的名字，也一一起灭；眼中只是树。' },
] as const

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function variantFromHash(): Variant {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/')
  if (parts[0] !== 'wushengwumie') return 'v1'
  if (parts[1] === 'v2') return 'v2'
  if (parts[1] === 'v3') return 'v3'
  return 'v1'
}

interface Mark {
  text: string | null
  kind: V3ConceptKind | null
}

function markAt(variant: Variant, elapsed: number): Mark {
  if (variant === 'v2') {
    return { text: v2NameAt(elapsed), kind: null }
  }
  if (variant === 'v3') {
    const concept = v3ConceptAt(elapsed)
    return {
      text: concept ? concept.text : null,
      kind: concept ? concept.kind : null,
    }
  }
  return { text: null, kind: null }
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

  const [variant, setVariant] = useState<Variant>(() => variantFromHash())
  const [status, setStatus] = useState<Status>(() =>
    prefersReducedMotion() ? 'idle' : 'playing',
  )
  const [phase, setPhase] = useState(0)
  const [mark, setMark] = useState<Mark>(() => markAt(variantFromHash(), 0))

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
    setMark(markAt(variant, 0))

    let lastWidth = 0
    let lastHeight = 0
    let lastDpr = 0
    let frameId = 0
    let previous = performance.now()
    let lastPhase = -1
    let lastText: string | null | undefined = undefined
    let lastKind: string | null | undefined = undefined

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
      if (variant === 'v2') {
        runtime.layout = computeV2Layout(width, height, dpr)
      } else if (variant === 'v3') {
        runtime.layout = computeV3Layout(width, height, dpr)
      } else {
        runtime.layout = computeWushengLayout(width, height, dpr)
      }
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const delta = Math.min(now - previous, 64)
      previous = now
      if (runtime.playing) runtime.elapsed += delta

      const nextPhase =
        variant === 'v1'
          ? phaseAt(runtime.elapsed)
          : v2PhaseAt(runtime.elapsed)
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase
        setPhase(nextPhase)
      }

      if (variant !== 'v1') {
        const next = markAt(variant, runtime.elapsed)
        if (next.text !== lastText || next.kind !== lastKind) {
          lastText = next.text
          lastKind = next.kind
          setMark(next)
        }
      }

      const layout = runtime.layout
      if (layout) {
        if (variant === 'v3') {
          drawV3Scene(context, layout as V3Layout, runtime.elapsed)
        } else if (variant === 'v2') {
          drawV2Scene(context, layout as V2Layout, runtime.elapsed)
        } else {
          drawWushengScene(context, layout as WushengLayout, runtime.elapsed)
        }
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
    setMark(markAt(variant, 0))
  }

  const runLabel =
    status === 'playing' ? '暂停' : status === 'paused' ? '继续' : '开始'
  const current =
    variant === 'v3'
      ? V3_PHASE_COPY[phase]
      : variant === 'v2'
        ? V2_PHASE_COPY[phase]
        : PHASE_COPY[phase]
  const canvasLabel =
    variant === 'v3'
      ? '暖纸色上，左边是一只墨线画成的眼睛，眼珠偏在右边，正往右看；眼睛左边固定写着这一程的念头：「树灭，材生」「材灭，桌生」「桌灭，柴生」「柴灭，饭生」「饭灭，人生」「人灭，土生」「土灭，树生」，末了是「无生无灭」。灭与生总是一同起、一同散，文字不移动，只随相淡入淡出。眼前一支箭头指向一个小圆圈，两条虚线从小圆圈向右张开成视线范围，框住右边一个虚线圆角方框。方框里有一小片地，物就在框里自己变化：树倒成材、材拼成桌、桌劈成柴、柴煮成饭、饭养成人、人归于土、土里又长出树，周而复始。物本身没有名字，名字只在眼睛左边的念头里。'
      : variant === 'v2'
        ? '暖纸色上，一轮里依次出现：一棵树立着被锯倒，木料滚成一叠；木料破成桌面与桌腿，拼成一张桌；桌子开裂、歪倒，被斧头劈成一堆柴；柴进了灶，火起，锅里的饭盛进一只碗；碗里的饭被一双筷子夹给一位老人，饭尽碗空；土从老人身前长起来，盖住他，人渐渐沉入土中；土里长出一株新芽，新芽长高，又成开头那棵大树，周而复始。一道朱砂相线随一相生而续笔、随一相灭而回笔，一枚名印在右上角钤下：树、材、桌、柴、饭、人、土，又到树；两相之间，相线回尽、名印抬起，那一刻没有相，也没有名。'
        : '一棵树被伐成木材，木材做成桌子，桌子拆作柴，柴火烧熟一碗饭，饭被一位老人吃下，老人又归于土，土里长出一棵新的树。画面以朱砂圈相、以名印安名：树、材、桌、柴、饭、人、土，最后又回到树。'

  return (
    <section
      className="wusheng"
      data-phase={phase}
      data-status={status}
      data-variant={variant}
      aria-labelledby="wusheng-title"
    >
      <canvas
        ref={canvasRef}
        className="wusheng-canvas"
        role="img"
        aria-label={canvasLabel}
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

      <nav className="wusheng-versions" aria-label="无生无灭的三个版本">
        <a
          className="wusheng-version"
          href="#/wushengwumie"
          aria-current={variant === 'v1' ? 'page' : undefined}
        >
          原版
        </a>
        <span className="wusheng-version-sep" aria-hidden="true">
          /
        </span>
        <a
          className="wusheng-version"
          href="#/wushengwumie/v2"
          aria-current={variant === 'v2' ? 'page' : undefined}
        >
          重构
        </a>
        <span className="wusheng-version-sep" aria-hidden="true">
          /
        </span>
        <a
          className="wusheng-version"
          href="#/wushengwumie/v3"
          aria-current={variant === 'v3' ? 'page' : undefined}
        >
          心眼
        </a>
      </nav>

      <div className="wusheng-foot">
        <p className="wusheng-caption" aria-live="polite">
          {variant === 'v3' ? (
            <span
              className="wusheng-name wusheng-name--word"
              data-kind={mark.kind ?? undefined}
              data-empty={mark.text === null ? 'true' : undefined}
              aria-hidden="true"
            >
              {mark.text ?? '见'}
            </span>
          ) : variant === 'v2' ? (
            <span
              className="wusheng-name"
              data-empty={mark.text === null ? 'true' : undefined}
              aria-hidden="true"
            >
              {mark.text ?? '无'}
            </span>
          ) : null}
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
