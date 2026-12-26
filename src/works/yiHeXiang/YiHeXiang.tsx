import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { buildGrainField, type GrainStroke } from './grain'
import { buildShapes, SAMPLE_COUNT, type Vec } from './shapes'
import './YiHeXiang.css'

const LAST = 6
const DRAW_MS = 1700
const MORPH_MS = 1400
const LAST_MORPH_MS = 1700
const HOLD_MS = 2300
const TAU = Math.PI * 2
const WIDE_BREAKPOINT = 1020

interface Chapter {
  label: string
  caption: string
}

const chapters: Chapter[] = [
  { label: '桌子', caption: '一张桌子，立在眼前。' },
  { label: '木纹', caption: '顺着木纹看进去，是树的年轮，是时间。' },
  { label: '树', caption: '木料，曾是一棵树。' },
  { label: '雨', caption: '树喝过的雨，来自云、风与江河。' },
  { label: '光', caption: '它也晒过同一轮太阳的光。' },
  { label: '手', caption: '还经过许多双手、刨凿与山路。' },
  { label: '合', caption: '万物，在这张桌子里相遇。' },
]

const PHASE_TOTALS = chapters.map((_, index) =>
  index === 0
    ? DRAW_MS + HOLD_MS
    : index === LAST
      ? LAST_MORPH_MS
      : MORPH_MS + HOLD_MS,
)

// 每一幕木纹场的浓淡：木纹与“合”时最盛，其余形态让它退到远处。
const GRAIN_LEVELS = [0.25, 0.9, 0.48, 0.44, 0.55, 0.48, 0.92]

interface Layout {
  width: number
  height: number
  dpr: number
  centerX: number
  centerY: number
  scale: number
  lineWidth: number
}

interface Ripple {
  x: number
  y: number
  start: number
  amplitude: number
  speed: number
  life: number
}

interface PointerState {
  down: boolean
  id: number
  startX: number
  startY: number
  x: number
  y: number
  lastRippleAt: number
  travelled: number
}

interface Runtime {
  phase: number
  elapsed: number
  playing: boolean
  finished: boolean
  started: boolean
  reduced: boolean
  pointer: PointerState
  ripples: Ripple[]
  shapes: Vec[][]
  grain: GrainStroke[]
  layout: Layout | null
}

function idlePointer(): PointerState {
  return {
    down: false,
    id: -1,
    startX: 0,
    startY: 0,
    x: 0,
    y: 0,
    lastRippleAt: 0,
    travelled: 0,
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function createRuntime(): Runtime {
  const reduced = prefersReducedMotion()
  return {
    phase: 0,
    elapsed: reduced ? DRAW_MS : 0,
    playing: !reduced,
    finished: false,
    started: !reduced,
    reduced,
    pointer: idlePointer(),
    ripples: [],
    shapes: [],
    grain: [],
    layout: null,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function easeInOut(t: number) {
  return t * t * t * (t * (6 * t - 15) + 10)
}

function computeLayout(width: number, height: number, dpr: number): Layout {
  const wide = width >= WIDE_BREAKPOINT
  const contentWidth = Math.min(width, 1280)
  const contentLeft = (width - contentWidth) / 2
  const heroMax = wide
    ? Math.min(height * 0.68, width * 0.44, 620)
    : Math.min(width * 0.84, height * 0.6, 560)

  return {
    width,
    height,
    dpr,
    centerX: wide ? contentLeft + contentWidth * 0.61 : width / 2,
    centerY: wide ? height * 0.47 : height * 0.51,
    scale: heroMax / 1000,
    lineWidth: width < 600 ? 1.9 : 2.25,
  }
}

function addRipple(
  runtime: Runtime,
  x: number,
  y: number,
  amplitude: number,
  now = performance.now(),
) {
  runtime.ripples.push({
    x,
    y,
    start: now,
    amplitude,
    speed: 350,
    life: 4.2,
  })
  if (runtime.ripples.length > 8) {
    runtime.ripples.splice(0, runtime.ripples.length - 8)
  }
}

/**
 * 位移场：按住时不只拨动一根线，而是把附近整片纹理一起带走；
 * 松手后的圆波会慢慢走过整张画面，让远处的线也跟着起伏。
 */
function getDisplacement(
  runtime: Runtime,
  px: number,
  py: number,
  now: number,
  out: Vec,
) {
  let dx = 0
  let dy = 0
  const pointer = runtime.pointer
  const layout = runtime.layout

  if (pointer.down && layout) {
    const sigma = Math.max(70, Math.min(layout.width, layout.height) * 0.17)
    const distance = Math.hypot(px - pointer.startX, py - pointer.startY)
    const weight = Math.exp(
      -(distance * distance) / (2 * sigma * sigma),
    )
    dx += (pointer.x - pointer.startX) * weight
    dy += (pointer.y - pointer.startY) * weight
  }

  if (!runtime.reduced) {
    // 极轻的呼吸：即使没人碰它，整片纹理也在缓缓换气。
    dy +=
      Math.sin(now * 0.00052 + px * 0.006 + py * 0.011) *
      (runtime.playing ? 1.05 : 0.75)
  }

  for (const ripple of runtime.ripples) {
    const age = (now - ripple.start) / 1000
    if (age < 0 || age >= ripple.life) continue
    const vx = px - ripple.x
    const vy = py - ripple.y
    const distance = Math.hypot(vx, vy) || 0.001
    const front = age * ripple.speed
    const width = 52 + age * 46
    const envelope =
      Math.exp(-Math.pow((distance - front) / width, 2) * 0.5) *
      Math.exp((-age * 2.4) / ripple.life)
    const wave = Math.sin((distance - front) * 0.045) * envelope * ripple.amplitude
    dx += (vx / distance) * wave
    dy += (vy / distance) * wave
  }

  out.x = dx
  out.y = dy
}

function traceSmoothPath(
  ctx: CanvasRenderingContext2D,
  points: Vec[],
  count: number,
  closed: boolean,
) {
  if (count < 2) return
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)

  if (!closed) {
    for (let index = 0; index < count - 1; index += 1) {
      const p0 = points[Math.max(0, index - 1)]
      const p1 = points[index]
      const p2 = points[index + 1]
      const p3 = points[Math.min(count - 1, index + 2)]
      ctx.bezierCurveTo(
        p1.x + (p2.x - p0.x) / 6,
        p1.y + (p2.y - p0.y) / 6,
        p2.x - (p3.x - p1.x) / 6,
        p2.y - (p3.y - p1.y) / 6,
        p2.x,
        p2.y,
      )
    }
    return
  }

  for (let index = 0; index < count; index += 1) {
    const p0 = points[(index - 1 + count) % count]
    const p1 = points[index]
    const p2 = points[(index + 1) % count]
    const p3 = points[(index + 2) % count]
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    )
  }
  ctx.closePath()
}

function drawGrain(
  ctx: CanvasRenderingContext2D,
  runtime: Runtime,
  level: number,
  now: number,
) {
  if (level < 0.01) return
  const displacement: Vec = { x: 0, y: 0 }
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  for (const stroke of runtime.grain) {
    const alpha = stroke.alpha * level
    if (alpha < 0.004) continue
    const count = stroke.xs.length
    ctx.beginPath()
    for (let index = 0; index < count; index += 1) {
      const px = stroke.xs[index]
      const py = stroke.ys[index]
      getDisplacement(runtime, px, py, now, displacement)
      const x = px + displacement.x
      const y = py + displacement.y
      if (index === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (stroke.closed) ctx.closePath()
    ctx.strokeStyle = `rgba(236, 222, 200, ${alpha.toFixed(3)})`
    ctx.lineWidth = stroke.width
    ctx.stroke()
  }

  ctx.restore()
}

function drawHero(
  ctx: CanvasRenderingContext2D,
  points: Vec[],
  count: number,
  closed: boolean,
  lineWidth: number,
  finished: boolean,
) {
  if (count < 2) return
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  traceSmoothPath(ctx, points, count, closed)

  ctx.strokeStyle = 'rgba(199, 106, 77, 0.075)'
  ctx.lineWidth = lineWidth * 7
  ctx.stroke()

  ctx.strokeStyle = 'rgba(239, 225, 202, 0.1)'
  ctx.lineWidth = lineWidth * 2.6
  ctx.stroke()

  ctx.shadowColor = finished
    ? 'rgba(244, 190, 138, 0.62)'
    : 'rgba(243, 204, 161, 0.46)'
  ctx.shadowBlur = finished ? lineWidth * 6 : lineWidth * 4.6
  ctx.strokeStyle = '#f0e3ce'
  ctx.lineWidth = lineWidth
  ctx.stroke()
  ctx.restore()
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  runtime: Runtime,
  now: number,
) {
  const layout = runtime.layout
  if (!layout || runtime.shapes.length === 0) return
  const { width, height, dpr } = layout

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  let drawProgress = 1
  let morphProgress = 1
  let current: Vec[]

  if (runtime.phase === 0) {
    drawProgress = clamp(runtime.elapsed / DRAW_MS, 0, 1)
    current = runtime.shapes[0]
  } else {
    const duration =
      runtime.phase === LAST ? LAST_MORPH_MS : MORPH_MS
    morphProgress = clamp(runtime.elapsed / duration, 0, 1)
    const eased = easeInOut(morphProgress)
    const from = runtime.shapes[runtime.phase - 1]
    const to = runtime.shapes[runtime.phase]
    current = to
    if (morphProgress < 1) {
      current = from.map((point, index) => ({
        x: lerp(point.x, to[index].x, eased),
        y: lerp(point.y, to[index].y, eased),
      }))
    }
  }

  const grainLevel =
    runtime.phase === 0
      ? lerp(0.08, GRAIN_LEVELS[0], easeInOut(drawProgress))
      : lerp(
          GRAIN_LEVELS[runtime.phase - 1],
          GRAIN_LEVELS[runtime.phase],
          easeInOut(morphProgress),
        )
  drawGrain(ctx, runtime, grainLevel, now)

  const breath =
    runtime.reduced
      ? 1
      : 1 + Math.sin(now * 0.00082 + runtime.phase * 1.1) * 0.007
  const displacement: Vec = { x: 0, y: 0 }
  const screenPoints: Vec[] = []
  for (const point of current) {
    const nx = 500 + (point.x - 500) * breath
    const ny = 500 + (point.y - 500) * breath
    const baseX = layout.centerX + (nx - 500) * layout.scale
    const baseY = layout.centerY + (ny - 500) * layout.scale
    getDisplacement(runtime, baseX, baseY, now, displacement)
    screenPoints.push({
      x: baseX + displacement.x,
      y: baseY + displacement.y,
    })
  }

  if (runtime.phase === 0) {
    if (drawProgress <= 0) return
    const count =
      drawProgress >= 1
        ? SAMPLE_COUNT
        : Math.max(2, Math.ceil(SAMPLE_COUNT * drawProgress))
    drawHero(ctx, screenPoints, count, drawProgress >= 1, layout.lineWidth, false)

    if (drawProgress < 1) {
      const tip = screenPoints[Math.min(count - 1, SAMPLE_COUNT - 1)]
      ctx.save()
      ctx.shadowColor = 'rgba(235, 148, 99, 0.9)'
      ctx.shadowBlur = 22
      ctx.fillStyle = '#f2d9b9'
      ctx.beginPath()
      ctx.arc(tip.x, tip.y, layout.lineWidth * 1.45, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
    return
  }

  drawHero(
    ctx,
    screenPoints,
    SAMPLE_COUNT,
    true,
    layout.lineWidth,
    runtime.finished && runtime.phase === LAST,
  )
}

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.4 3.3v9.4L12.7 8z" fill="currentColor" />
    </svg>
  )
}

function PauseGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M5.4 3.6v8.8M10.6 3.6v8.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ReplayGlyph() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M13.2 8a5.2 5.2 0 1 1-1.4-3.5M13.1 2.7v3.6H9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function YiHeXiang() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 动画状态放在一个稳定的对象里：界面只订阅 phase / playing / finished，
  // 画布内的连续数值则留给 requestAnimationFrame 直接读写。
  const runtimeRef = useRef<Runtime | null>(null)
  if (runtimeRef.current === null) runtimeRef.current = createRuntime()

  const [phase, setPhase] = useState(0)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [finished, setFinished] = useState(false)
  const [started, setStarted] = useState(playing)

  function requireRuntime() {
    const runtime = runtimeRef.current
    if (!runtime) throw new Error('YiHeXiang runtime is not ready')
    return runtime
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rt = runtimeRef.current
    if (!rt) return

    rt.shapes = buildShapes()

    let lastWidth = 0
    let lastHeight = 0
    let lastDpr = 0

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
      rt.layout = computeLayout(width, height, dpr)
      rt.grain = buildGrainField(width, height)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    let frameId = 0
    let previous = performance.now()

    const frame = (now: number) => {
      const delta = Math.min(now - previous, 64)
      previous = now

      if (rt.playing && !rt.finished) {
        rt.elapsed += delta
        let phaseChanged = false
        while (
          rt.phase < LAST &&
          rt.elapsed >= PHASE_TOTALS[rt.phase]
        ) {
          rt.elapsed -= PHASE_TOTALS[rt.phase]
          rt.phase += 1
          phaseChanged = true
        }
        if (rt.phase === LAST && rt.elapsed >= LAST_MORPH_MS) {
          rt.elapsed = LAST_MORPH_MS
          rt.playing = false
          rt.finished = true
          rt.started = true
          setPlaying(false)
          setFinished(true)
        }
        if (phaseChanged) setPhase(rt.phase)
      }

      if (rt.ripples.length > 0) {
        rt.ripples = rt.ripples.filter(
          (ripple) => now - ripple.start < ripple.life * 1000,
        )
      }

      drawScene(ctx, rt, now)
      frameId = window.requestAnimationFrame(frame)
    }

    frameId = window.requestAnimationFrame(frame)

    return () => {
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [])

  function pauseForTouch() {
    const runtime = requireRuntime()
    if (!runtime.playing) return
    runtime.playing = false
    setPlaying(false)
  }

  function canvasPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return
    const runtime = requireRuntime()
    const point = canvasPoint(event)
    const now = performance.now()
    runtime.pointer = {
      down: true,
      id: event.pointerId,
      startX: point.x,
      startY: point.y,
      x: point.x,
      y: point.y,
      lastRippleAt: now,
      travelled: 0,
    }
    pauseForTouch()
    addRipple(runtime, point.x, point.y, 6.5, now)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const runtime = requireRuntime()
    const pointer = runtime.pointer
    if (!pointer.down || pointer.id !== event.pointerId) return
    const point = canvasPoint(event)
    const now = performance.now()
    pointer.travelled += Math.hypot(point.x - pointer.x, point.y - pointer.y)
    pointer.x = point.x
    pointer.y = point.y
    if (now - pointer.lastRippleAt > 140 && pointer.travelled > 14) {
      addRipple(runtime, point.x, point.y, 3.2, now)
      pointer.lastRippleAt = now
    }
  }

  function handlePointerEnd(
    event: ReactPointerEvent<HTMLCanvasElement>,
    withRipple: boolean,
  ) {
    const runtime = requireRuntime()
    const pointer = runtime.pointer
    if (!pointer.down || pointer.id !== event.pointerId) return
    pointer.down = false
    if (withRipple) {
      addRipple(
        runtime,
        pointer.x,
        pointer.y,
        Math.min(16, 8 + pointer.travelled * 0.025),
      )
    }
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function jumpToPhase(index: number) {
    const runtime = requireRuntime()
    runtime.phase = index
    runtime.elapsed =
      index === 0 ? DRAW_MS : index === LAST ? LAST_MORPH_MS : MORPH_MS
    runtime.playing = false
    runtime.finished = index === LAST
    runtime.started = true
    runtime.ripples = []
    runtime.pointer.down = false
    setPhase(index)
    setPlaying(false)
    setFinished(index === LAST)
    setStarted(true)
  }

  function replay() {
    const runtime = requireRuntime()
    runtime.phase = 0
    runtime.elapsed = 0
    runtime.playing = true
    runtime.finished = false
    runtime.started = true
    runtime.ripples = []
    runtime.pointer.down = false
    setPhase(0)
    setPlaying(true)
    setFinished(false)
    setStarted(true)
  }

  function handlePrimary() {
    const runtime = requireRuntime()
    if (runtime.finished) {
      replay()
      return
    }
    if (runtime.playing) {
      runtime.playing = false
      setPlaying(false)
      return
    }
    if (!runtime.started) runtime.elapsed = 0
    runtime.playing = true
    runtime.started = true
    setPlaying(true)
    setStarted(true)
  }

  function handleLostPointerCapture(
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) {
    const runtime = requireRuntime()
    if (runtime.pointer.id === event.pointerId) {
      runtime.pointer.down = false
    }
  }

  const primaryLabel = playing
    ? '暂停'
    : finished
      ? '重走一遍'
      : started
        ? '继续引导'
        : '开始引导'
  const hintText = finished
    ? '按住任意一处 · 轻轻拖动'
    : playing
      ? '拖动画面，可随时停下'
      : started
        ? '已停下 · 拖动画面，万物同息'
        : '按住任意一处 · 轻轻拖动'

  return (
    <section
      className="yhx"
      data-phase={phase}
      data-finished={finished}
      aria-labelledby="yhx-title"
    >
      <canvas
        ref={canvasRef}
        className="yhx-canvas"
        role="img"
        aria-label="一条墨线在桌子、木纹、树、雨、阳光与手之间缓缓变形，最后回到桌子。按住并拖动画面任意位置，整片木纹会一起起伏。"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => handlePointerEnd(event, true)}
        onPointerCancel={(event) => handlePointerEnd(event, false)}
        onLostPointerCapture={handleLostPointerCapture}
      />

      <div className="yhx-top">
        <header className="yhx-heading">
          <p className="yhx-eyebrow">
            <span className="yhx-eyebrow-rule" aria-hidden="true" />
            缘起 · 第二图
          </p>
          <h1 id="yhx-title">一合相</h1>
          <p className="yhx-subtitle">一条线，一张桌子，万物。</p>
        </header>

        <div className="yhx-rail" role="group" aria-label="引导步骤">
          {chapters.map((chapter, index) => (
            <button
              key={chapter.label}
              type="button"
              className="yhx-dot"
              aria-label={`${index + 1}：${chapter.label}`}
              aria-current={index === phase ? 'step' : undefined}
              title={chapter.label}
              onClick={() => jumpToPhase(index)}
            >
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div className="yhx-bottom">
        <div
          className="yhx-caption"
          aria-live={playing ? 'off' : 'polite'}
          aria-atomic="true"
        >
          <p key={phase} className="yhx-caption-line">
            {chapters[phase].caption}
          </p>
          {finished && (
            <p className="yhx-koan">一即一切 · 一切即一</p>
          )}
        </div>

        <div className="yhx-controls">
          <button
            type="button"
            className="yhx-primary"
            onClick={handlePrimary}
          >
            {playing ? (
              <PauseGlyph />
            ) : finished ? (
              <ReplayGlyph />
            ) : (
              <PlayGlyph />
            )}
            <span>{primaryLabel}</span>
          </button>
          <span className="yhx-step" aria-hidden="true">
            {String(phase + 1).padStart(2, '0')}
            <i> / </i>
            {String(chapters.length).padStart(2, '0')}
          </span>
        </div>

        <p className="yhx-hint">{hintText}</p>
      </div>
    </section>
  )
}
