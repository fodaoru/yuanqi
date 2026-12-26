import { useEffect, useRef, useState } from 'react'
import {
  CUP_BASE,
  CUP_BODY,
  CUP_FOOT,
  CUP_INNER,
  CUP_INNER_ARC,
  CUP_RIM,
  CUP_SILHOUETTE,
} from '../kong/cup'
import './WuChang.css'

interface Layout {
  width: number
  height: number
  dpr: number
  centerX: number
  centerY: number
  radius: number
}

interface Runtime {
  layout: Layout | null
  elapsed: number
  playing: boolean
  seed: number
}

type Status = 'idle' | 'running' | 'paused' | 'done'

const TAU = Math.PI * 2

// 一壶茶冷透的时间，也是这只冰杯的一生。
const HOLD_ICE_MS = 1600
const MELT_MS = 7600
const POOL_HOLD_START_MS = HOLD_ICE_MS + MELT_MS
const POOL_HOLD_MS = 1800
const EVAP_START_MS = POOL_HOLD_START_MS + POOL_HOLD_MS
const EVAP_MS = 6200
const TOTAL_MS = EVAP_START_MS + EVAP_MS

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  if (edge0 === edge1) return value < edge0 ? 0 : 1
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function seeded(index: number, seed: number) {
  const value = Math.sin(index * 127.1 + seed * 311.7 + 17.13) * 43758.5453
  return value - Math.floor(value)
}

function computeLayout(width: number, height: number, dpr: number): Layout {
  const wide = width >= 900

  if (wide) {
    const contentWidth = Math.min(width, 1280)
    const contentLeft = (width - contentWidth) / 2
    return {
      width,
      height,
      dpr,
      centerX: contentLeft + contentWidth * 0.61,
      centerY: height * 0.45,
      radius: Math.min(width * 0.27, height * 0.4),
    }
  }

  return {
    width,
    height,
    dpr,
    centerX: width / 2,
    centerY: height * 0.55,
    radius: Math.min(width * 0.46, height * 0.31),
  }
}

interface CupPaths {
  silhouette: Path2D
  inner: Path2D
  rim: Path2D
  body: Path2D
  foot: Path2D
  base: Path2D
  innerArc: Path2D
}

let cupPaths: CupPaths | null = null

function getCupPaths(): CupPaths {
  if (!cupPaths) {
    cupPaths = {
      silhouette: new Path2D(CUP_SILHOUETTE),
      inner: new Path2D(CUP_INNER),
      rim: new Path2D(CUP_RIM),
      body: new Path2D(CUP_BODY),
      foot: new Path2D(CUP_FOOT),
      base: new Path2D(CUP_BASE),
      innerArc: new Path2D(CUP_INNER_ARC),
    }
  }
  return cupPaths
}

const CUP_WIDTH_FACTOR = 0.7
const CUP_BASE_Y = 780
const CUP_CENTER_Y = 544
const CUP_WIDTH_UNIT = 470

function drawSparkle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  alpha: number,
) {
  if (alpha < 0.01) return
  context.save()
  context.globalAlpha = alpha
  context.fillStyle = 'rgba(255, 255, 250, 0.92)'
  context.beginPath()
  context.moveTo(x, y - size)
  context.quadraticCurveTo(x + size * 0.11, y - size * 0.11, x + size, y)
  context.quadraticCurveTo(x + size * 0.11, y + size * 0.11, x, y + size)
  context.quadraticCurveTo(x - size * 0.11, y + size * 0.11, x - size, y)
  context.quadraticCurveTo(x - size * 0.11, y - size * 0.11, x, y - size)
  context.fill()
  context.restore()
}

function drawCupDrops(
  context: CanvasRenderingContext2D,
  melt: number,
  opacity: number,
  seed: number,
) {
  const drops = [
    { x: -130, y: 470, start: 0.06, dist: 150, radius: 10 },
    { x: 75, y: 495, start: 0.13, dist: 190, radius: 8 },
    { x: -40, y: 520, start: 0.21, dist: 170, radius: 12 },
    { x: 125, y: 545, start: 0.28, dist: 135, radius: 7 },
    { x: -120, y: 570, start: 0.35, dist: 120, radius: 8 },
    { x: 30, y: 600, start: 0.43, dist: 100, radius: 11 },
    { x: 95, y: 595, start: 0.5, dist: 100, radius: 6 },
    { x: -70, y: 620, start: 0.57, dist: 80, radius: 7 },
  ]

  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  drops.forEach((drop, index) => {
    const start = drop.start + (seeded(index + 31, seed) - 0.5) * 0.025
    const progress = clamp((melt - start) / 0.22, 0, 1)
    if (progress <= 0 || progress >= 1) return
    const eased = smoothstep(0, 1, progress)
    const fade = Math.sin(eased * Math.PI)
    if (fade < 0.02) return
    const x = 500 + drop.x + (seeded(index + 71, seed) - 0.5) * 18
    const y = drop.y + eased * drop.dist
    const radius = drop.radius

    context.save()
    context.globalAlpha = opacity * fade
    context.strokeStyle = 'rgba(229, 250, 252, 0.62)'
    context.lineWidth = radius * 0.5
    context.beginPath()
    context.moveTo(x, y - radius * 2.6)
    context.quadraticCurveTo(x + 2, y - radius * 1.7, x, y - radius * 0.6)
    context.stroke()

    context.beginPath()
    context.ellipse(x, y, radius * 0.8, radius * 1.15, 0, 0, TAU)
    context.fillStyle = 'rgba(222, 248, 252, 0.92)'
    context.fill()
    context.strokeStyle = 'rgba(66, 123, 138, 0.72)'
    context.lineWidth = 1.8
    context.stroke()
    context.beginPath()
    context.ellipse(
      x - radius * 0.22,
      y - radius * 0.28,
      radius * 0.23,
      radius * 0.3,
      -0.4,
      0,
      TAU,
    )
    context.fillStyle = 'rgba(255, 255, 255, 0.8)'
    context.fill()
    context.restore()
  })
  context.restore()
}

function drawIceCup(
  context: CanvasRenderingContext2D,
  layout: Layout,
  melt: number,
  elapsed: number,
  seed: number,
) {
  const opacity = 1 - smoothstep(0.3, 0.92, melt)
  if (opacity < 0.002) return
  const paths = getCupPaths()
  const scale = (layout.radius * CUP_WIDTH_FACTOR) / CUP_WIDTH_UNIT
  const baseY =
    layout.centerY + (CUP_BASE_Y - CUP_CENTER_Y) * scale
  const squash = smoothstep(0, 1, melt)
  const scaleX = scale * (1 + 0.28 * squash)
  const scaleY = scale * (1 - 0.62 * squash)
  const rimVisibility = 1 - smoothstep(0.05, 0.56, melt)
  const detailVisibility = 1 - smoothstep(0.18, 0.78, melt)
  const lineWidth = Math.max(2.3, 1.55 / scale)

  context.save()
  context.translate(layout.centerX, baseY)
  context.scale(scaleX, scaleY)
  context.translate(-500, -CUP_BASE_Y)
  context.lineCap = 'round'
  context.lineJoin = 'round'

  // 结冰的实体：冰白、浅青、和透下去的光。
  const ice = context.createLinearGradient(250, 310, 760, 790)
  ice.addColorStop(0, 'rgba(241, 252, 250, 0.88)')
  ice.addColorStop(0.34, 'rgba(201, 232, 235, 0.78)')
  ice.addColorStop(0.7, 'rgba(139, 189, 199, 0.68)')
  ice.addColorStop(1, 'rgba(89, 143, 158, 0.61)')
  context.save()
  context.globalAlpha = opacity
  context.fillStyle = ice
  context.fill(paths.silhouette)
  context.restore()

  context.save()
  context.globalAlpha = opacity * (0.25 + 0.75 * rimVisibility)
  context.fillStyle = 'rgba(219, 243, 244, 0.44)'
  context.fill(paths.inner)
  context.restore()

  // 冰里的断面：白亮的斜切面与颜色深一点的裂隙。
  if (detailVisibility > 0.01) {
    context.save()
    context.clip(paths.silhouette)
    context.globalAlpha = opacity * detailVisibility
    const facets: [number, number][][] = [
      [
        [292, 402],
        [423, 360],
        [358, 528],
        [278, 500],
      ],
      [
        [423, 360],
        [584, 350],
        [514, 470],
        [344, 512],
      ],
      [
        [584, 350],
        [710, 392],
        [676, 520],
        [530, 460],
      ],
      [
        [350, 560],
        [500, 500],
        [600, 570],
        [520, 676],
        [418, 668],
      ],
      [
        [600, 570],
        [676, 520],
        [704, 604],
        [646, 652],
      ],
    ]
    facets.forEach((points, index) => {
      context.beginPath()
      points.forEach(([x, y], pointIndex) => {
        if (pointIndex === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      })
      context.closePath()
      context.fillStyle =
        index % 2 === 0
          ? 'rgba(255, 255, 250, 0.17)'
          : 'rgba(54, 105, 119, 0.1)'
      context.fill()
    })

    context.strokeStyle = 'rgba(55, 105, 120, 0.3)'
    context.lineWidth = Math.max(1.2, 0.95 / scale)
    const facetLines: [number, number, number, number][] = [
      [423, 360, 514, 470],
      [514, 470, 676, 520],
      [344, 512, 500, 500],
      [500, 500, 646, 652],
      [358, 528, 418, 668],
    ]
    for (const [x1, y1, x2, y2] of facetLines) {
      context.beginPath()
      context.moveTo(x1, y1)
      context.lineTo(x2, y2)
      context.stroke()
    }
    context.restore()
  }

  // 杯壁外轮廓。
  context.save()
  context.globalAlpha = opacity
  context.strokeStyle = 'rgba(34, 77, 90, 0.9)'
  context.lineWidth = lineWidth
  context.stroke(paths.body)
  context.stroke(paths.foot)
  context.stroke(paths.base)
  context.restore()

  // 杯口、茶面与内线先化。
  context.save()
  context.globalAlpha = opacity * rimVisibility
  context.strokeStyle = 'rgba(44, 94, 108, 0.85)'
  context.lineWidth = lineWidth * 0.84
  context.stroke(paths.rim)
  context.stroke(paths.inner)
  context.stroke(paths.innerArc)
  context.restore()

  // 一道冰的高光。
  context.save()
  context.globalAlpha = opacity * (0.28 + 0.6 * rimVisibility)
  context.strokeStyle = 'rgba(255, 255, 250, 0.82)'
  context.lineWidth = lineWidth * 3.3
  context.beginPath()
  context.moveTo(384, 466)
  context.quadraticCurveTo(354, 548, 402, 610)
  context.stroke()
  context.restore()

  // 微小的冰晶反光。
  const sparklePoints = [
    [346, 410],
    [668, 450],
    [474, 544],
    [589, 604],
    [430, 628],
  ]
  for (let index = 0; index < sparklePoints.length; index += 1) {
    const [x, y] = sparklePoints[index]
    const twinkle = Math.max(
      0,
      Math.sin(elapsed * 0.0028 + index * 1.7 + seed * 0.6),
    )
    drawSparkle(
      context,
      x + (seeded(index + 5, seed) - 0.5) * 30,
      y + (seeded(index + 9, seed) - 0.5) * 30,
      7 + seeded(index + 2, seed) * 4,
      opacity * detailVisibility * (0.2 + 0.8 * twinkle),
    )
  }

  drawCupDrops(context, melt, opacity, seed)
  context.restore()
}

function drawPool(
  context: CanvasRenderingContext2D,
  layout: Layout,
  melt: number,
  evap: number,
  elapsed: number,
  seed: number,
) {
  const grow = smoothstep(0.14, 0.86, melt)
  const shrink = 1 - smoothstep(0, 0.98, evap)
  const alpha = grow * (1 - smoothstep(0.48, 0.99, evap))
  if (alpha < 0.002 || grow < 0.002) return
  const rx = layout.radius * 0.43 * grow * shrink
  const ry = layout.radius * 0.08 * grow * shrink
  if (rx < 0.4) return
  const cx = layout.centerX
  const cy = layout.centerY + layout.radius * 0.365

  context.save()
  context.globalAlpha = alpha
  context.beginPath()
  const points = 64
  for (let index = 0; index <= points; index += 1) {
    const angle = (index / points) * TAU
    const wobble =
      1 +
      0.055 * Math.sin(angle * 3 + seed * 0.7) +
      0.03 * Math.sin(angle * 5 + 1.2 + seed)
    const x = cx + Math.cos(angle) * rx * wobble
    const y = cy + Math.sin(angle) * ry * wobble
    if (index === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.closePath()
  const water = context.createLinearGradient(0, cy - ry, 0, cy + ry)
  water.addColorStop(0, 'rgba(222, 241, 243, 0.84)')
  water.addColorStop(0.48, 'rgba(169, 207, 214, 0.72)')
  water.addColorStop(1, 'rgba(107, 159, 170, 0.66)')
  context.fillStyle = water
  context.fill()
  context.strokeStyle = 'rgba(43, 91, 105, 0.48)'
  context.lineWidth = 1.1
  context.stroke()

  // 水面的反光与涟漪
  context.save()
  context.beginPath()
  context.ellipse(
    cx - rx * 0.28,
    cy - ry * 0.2,
    rx * 0.33,
    ry * 0.23,
    -0.07,
    0,
    TAU,
  )
  context.strokeStyle = 'rgba(255, 255, 251, 0.62)'
  context.lineWidth = Math.max(1.1, rx * 0.012)
  context.stroke()
  context.beginPath()
  context.ellipse(
    cx + rx * 0.35,
    cy + ry * 0.1,
    rx * 0.09,
    ry * 0.12,
    0.2,
    0,
    TAU,
  )
  context.fillStyle = 'rgba(250, 241, 206, 0.36)'
  context.fill()
  context.restore()

  if (evap < 0.35) {
    context.save()
    for (let index = 0; index < 3; index += 1) {
      const phase = ((elapsed / 1000) * 0.14 + index / 3) % 1
      const radius = rx * (0.18 + 0.72 * phase)
      context.beginPath()
      context.ellipse(cx, cy, radius, radius * (ry / rx), 0, 0, TAU)
      context.strokeStyle = `rgba(248, 255, 251, ${(0.22 * (1 - phase)).toFixed(3)})`
      context.lineWidth = 1
      context.stroke()
    }
    context.restore()
  }
  context.restore()
}

function drawVapor(
  context: CanvasRenderingContext2D,
  layout: Layout,
  evap: number,
  elapsed: number,
  seed: number,
) {
  const alpha =
    smoothstep(0.01, 0.32, evap) * (1 - smoothstep(0.74, 1, evap))
  if (alpha < 0.002) return
  const cx = layout.centerX
  const cy = layout.centerY + layout.radius * 0.365
  const radius = layout.radius
  context.save()
  context.lineCap = 'round'
  for (let index = 0; index < 5; index += 1) {
    const baseX =
      cx +
      (index - 2) * radius * 0.115 +
      (seeded(index + 12, seed) - 0.5) * radius * 0.06
    const height =
      radius *
      (0.22 + seeded(index + 14, seed) * 0.12) *
      smoothstep(0, 0.88, evap)
    const phase = elapsed * 0.00065 + index * 1.3 + seed
    context.beginPath()
    for (let step = 0; step <= 14; step += 1) {
      const t = step / 14
      const x =
        baseX +
        Math.sin(t * 4.2 + phase) * radius * 0.022 * t +
        Math.sin(t * 8 + phase * 0.6) * radius * 0.008 * t
      const y = cy - radius * 0.035 - t * height
      if (step === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.strokeStyle = `rgba(123, 162, 168, ${(alpha * (0.38 + 0.14 * (index % 2))).toFixed(3)})`
    context.lineWidth = 1.1 + (index % 2) * 0.35
    context.stroke()
  }
  context.restore()
}

function drawSun(
  context: CanvasRenderingContext2D,
  layout: Layout,
  elapsed: number,
) {
  const progress = clamp(elapsed / TOTAL_MS, 0, 1)
  const { centerX, centerY, radius } = layout
  const x = centerX + radius * 0.72
  const y = centerY - radius * 0.68 + radius * 0.09 * progress
  const glow = context.createRadialGradient(x, y, 0, x, y, radius * 0.56)
  glow.addColorStop(0, 'rgba(255, 240, 207, 0.56)')
  glow.addColorStop(0.46, 'rgba(255, 232, 191, 0.17)')
  glow.addColorStop(1, 'rgba(255, 232, 191, 0)')
  context.fillStyle = glow
  context.fillRect(
    centerX - radius * 2,
    centerY - radius * 2,
    radius * 4,
    radius * 4,
  )

  context.save()
  context.beginPath()
  context.arc(x, y, radius * 0.105, 0, TAU)
  context.fillStyle = 'rgba(246, 222, 174, 0.55)'
  context.fill()
  context.strokeStyle = 'rgba(178, 143, 95, 0.25)'
  context.lineWidth = 1
  context.stroke()
  context.restore()
}

function drawScene(
  context: CanvasRenderingContext2D,
  layout: Layout,
  elapsed: number,
  seed: number,
) {
  const { width, height, dpr, centerX, centerY, radius } = layout
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, width, height)
  const melt = smoothstep(HOLD_ICE_MS, POOL_HOLD_START_MS, elapsed)
  const evap = smoothstep(EVAP_START_MS, TOTAL_MS, elapsed)

  const cupScale = (radius * CUP_WIDTH_FACTOR) / CUP_WIDTH_UNIT
  const baseY = centerY + (CUP_BASE_Y - CUP_CENTER_Y) * cupScale

  // 暖光先落下来，冷的东西才开始失去形状。
  drawSun(context, layout, elapsed)

  // 一道很淡的桌面线；杯与水都散了，它还在这里。
  context.save()
  context.strokeStyle = 'rgba(39, 71, 78, 0.16)'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(centerX - radius * 0.65, baseY + radius * 0.054)
  context.lineTo(centerX + radius * 0.65, baseY + radius * 0.054)
  context.stroke()
  context.restore()

  // 杯下的落影
  const shadowAlpha = (1 - smoothstep(0.18, 0.78, melt)) * 0.11
  if (shadowAlpha > 0.002) {
    context.save()
    context.globalAlpha = shadowAlpha
    context.fillStyle = '#365b62'
    context.beginPath()
    context.ellipse(
      centerX,
      baseY + radius * 0.012,
      radius * 0.3,
      radius * 0.044,
      0,
      0,
      TAU,
    )
    context.fill()
    context.restore()
  }

  drawPool(context, layout, melt, evap, elapsed, seed)
  drawIceCup(context, layout, melt, elapsed, seed)
  drawVapor(context, layout, evap, elapsed, seed)
}

export default function WuChang() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const runtimeRef = useRef<Runtime | null>(null)
  if (runtimeRef.current === null) {
    runtimeRef.current = {
      layout: null,
      elapsed: 0,
      playing: !prefersReducedMotion(),
      seed: 0,
    }
  }
  const [status, setStatus] = useState<Status>(() =>
    prefersReducedMotion() ? 'idle' : 'running',
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const runtime = runtimeRef.current
    if (!canvas || !runtime) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    runtime.elapsed = 0
    runtime.seed = 0

    let lastWidth = 0
    let lastHeight = 0
    let lastDpr = 0
    let frameId = 0
    let previous = performance.now()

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
      runtime.layout = computeLayout(width, height, dpr)
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    window.addEventListener('resize', resize)

    const frame = (now: number) => {
      const delta = Math.min(now - previous, 64)
      previous = now

      if (runtime.playing) {
        runtime.elapsed = Math.min(TOTAL_MS, runtime.elapsed + delta)
        if (runtime.elapsed >= TOTAL_MS) {
          runtime.playing = false
          setStatus((current) => (current === 'done' ? current : 'done'))
        }
      }

      const layout = runtime.layout
      if (layout) drawScene(context, layout, runtime.elapsed, runtime.seed)
      if (rootRef.current) {
        rootRef.current.dataset.melt = smoothstep(
          HOLD_ICE_MS,
          POOL_HOLD_START_MS,
          runtime.elapsed,
        ).toFixed(3)
      }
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
    runtime.seed += 1
    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    setStatus(reduced ? 'idle' : 'running')
  }

  const runLabel =
    status === 'running'
      ? '暂停融化'
      : status === 'done'
        ? '已化尽'
        : status === 'paused'
          ? '继续融化'
          : '让它融化'

  return (
    <section
      ref={rootRef}
      className="wuchang"
      data-status={status}
      aria-labelledby="wuchang-title"
    >
      <canvas
        ref={canvasRef}
        className="wuchang-canvas"
        role="img"
        aria-label="暖光下放着一只透明的冰茶盏。它从边缘凝出水珠，慢慢塌下、化成水滩；随后水汽升起，连水也散去。可以再结一杯新的冰杯。"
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
          <span className="wuchang-caption-kicker">无常</span>
          {status === 'done'
            ? '刚才那一杯，已经没有了。'
            : '不待它碎，它已在化。'}
        </p>
        <div className="wuchang-actions">
          <p className="wuchang-hint">
            从一杯冰，到一滩水，再到一片空。
          </p>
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
            再结一杯
          </button>
        </div>
      </div>
    </section>
  )
}
