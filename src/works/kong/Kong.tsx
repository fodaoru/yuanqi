import { useEffect, useRef, useState } from 'react'
import {
  CUP_BASE,
  CUP_BODY,
  CUP_FOOT,
  CUP_INNER,
  CUP_INNER_ARC,
  CUP_RIM,
  CUP_SILHOUETTE,
  CUP_STEAM,
  clamp,
  smoothstep,
} from './cup'
import { FIELD_RINGS, type InkHue } from './fieldData'
import './Kong.css'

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
  reveal: number
  manualTarget: number
  autoTime: number
  playing: boolean
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'

const HUES: Record<InkHue, [number, number, number]> = {
  green: [48, 94, 78],
  warm: [121, 84, 51],
  ink: [29, 42, 36],
}

// 一次完整的「呼吸」：杯显 → 万法显 → 杯显。
// 停在两端的时间留得长一点，让眼睛来得及看。
const HOLD_CUP_MS = 2400
const FADE_TO_WORLD_MS = 3600
const WORLD_HOLD_START_MS = HOLD_CUP_MS + FADE_TO_WORLD_MS
const WORLD_HOLD_MS = 5200
const FADE_TO_CUP_START_MS = WORLD_HOLD_START_MS + WORLD_HOLD_MS
const FADE_TO_CUP_MS = 3600
const CYCLE_MS =
  FADE_TO_CUP_START_MS + FADE_TO_CUP_MS + 2000

interface CupPaths {
  silhouette: Path2D
  inner: Path2D
  rim: Path2D
  body: Path2D
  foot: Path2D
  base: Path2D
  innerArc: Path2D
  steam: Path2D[]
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
      steam: CUP_STEAM.map((d) => new Path2D(d)),
    }
  }
  return cupPaths
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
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
      centerY: height * 0.44,
      radius: Math.min(width * 0.25, height * 0.43),
    }
  }

  return {
    width,
    height,
    dpr,
    centerX: width / 2,
    centerY: height * 0.555,
    radius: Math.min(width * 0.5, height * 0.3),
  }
}

function autoReveal(time: number) {
  const local = ((time % CYCLE_MS) + CYCLE_MS) % CYCLE_MS
  if (local < HOLD_CUP_MS) return 0
  if (local < WORLD_HOLD_START_MS) {
    return smoothstep(HOLD_CUP_MS, WORLD_HOLD_START_MS, local)
  }
  if (local < FADE_TO_CUP_START_MS) return 1
  if (local < FADE_TO_CUP_START_MS + FADE_TO_CUP_MS) {
    return 1 - smoothstep(FADE_TO_CUP_START_MS, FADE_TO_CUP_START_MS + FADE_TO_CUP_MS, local)
  }
  return 0
}

function seeded(index: number) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

function rgba(hue: InkHue, alpha: number) {
  const [r, g, b] = HUES[hue]
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`
}

/**
 * 万法的曼荼罗。
 * 三圈、八十四种条件从四周围向中央的杯子；
 * 文字、连线和轨道都在同一个「呼吸」里由淡到明。
 */
function drawField(
  context: CanvasRenderingContext2D,
  layout: Layout,
  reveal: number,
) {
  const { centerX, centerY, radius, dpr, width, height } = layout
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, width, height)

  const fieldLight = 0.1 + 0.9 * reveal

  // 当万法显出来时，杯子的位置像被一层淡淡的青光托起。
  const glow = context.createRadialGradient(
    centerX,
    centerY,
    radius * 0.04,
    centerX,
    centerY,
    radius * 1.15,
  )
  glow.addColorStop(0, `rgba(255, 252, 238, ${(0.34 * reveal).toFixed(3)})`)
  glow.addColorStop(
    0.55,
    `rgba(174, 198, 178, ${(0.12 * reveal).toFixed(3)})`,
  )
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = glow
  context.fillRect(
    centerX - radius * 2,
    centerY - radius * 2,
    radius * 4,
    radius * 4,
  )

  context.save()
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  // 每一圈的真实节点位置（以固定伪随机做一点不均匀，避免机械的同心圆）
  const nodes = FIELD_RINGS.map((ring, ringIndex) => {
    const count = ring.words.length
    const step = TAU / count
    return ring.words.map((item, index) => {
      const angle =
        -Math.PI / 2 +
        step * index +
        (seeded(ringIndex * 100 + index) - 0.5) * ring.angleJitter
      const nodeRadius =
        radius *
        ring.radiusFactor *
        (1 + (seeded(ringIndex * 100 + index + 40) - 0.5) * ring.radiusJitter)
      return {
        hue: item.hue,
        text: item.text,
        angle,
        nodeRadius,
        x: centerX + Math.cos(angle) * nodeRadius,
        y: centerY + Math.sin(angle) * nodeRadius,
        font: clamp(
          radius * ring.fontScale,
          ring.minFont,
          ring.maxFont,
        ),
        weight: ring.weight,
        opacity: ring.opacity,
        bend:
          (seeded(ringIndex * 100 + index + 80) - 0.5) *
          (ringIndex === 0 ? 0.09 : 0.06),
      }
    })
  })

  // 1) 从万法指向杯心的细线。它们先画，文字会盖在上面。
  context.save()
  context.lineCap = 'round'
  const lineScales = [0.43, 0.27, 0.18]
  nodes.forEach((ringNodes, ringIndex) => {
    for (const node of ringNodes) {
      const endRadius = radius * 0.335
      const endX = centerX + Math.cos(node.angle) * endRadius
      const endY = centerY + Math.sin(node.angle) * endRadius
      const controlAngle = node.angle + node.bend
      const controlRadius = (node.nodeRadius + endRadius) * 0.47
      const controlX = centerX + Math.cos(controlAngle) * controlRadius
      const controlY = centerY + Math.sin(controlAngle) * controlRadius

      context.beginPath()
      context.moveTo(node.x, node.y)
      context.quadraticCurveTo(controlX, controlY, endX, endY)
      context.strokeStyle = rgba(node.hue, lineScales[ringIndex] * fieldLight)
      context.lineWidth = ringIndex === 0 ? 1.05 : 0.8
      context.stroke()
    }
  })
  context.restore()

  // 2) 三道很淡的虚线轨道，给这片星空一点秩序。
  context.save()
  context.setLineDash([1.4, 7])
  context.lineCap = 'round'
  for (const ring of FIELD_RINGS) {
    context.beginPath()
    context.arc(
      centerX,
      centerY,
      radius * ring.radiusFactor * 1.045,
      0,
      TAU,
    )
    context.strokeStyle = `rgba(43, 72, 59, ${(0.2 * fieldLight).toFixed(3)})`
    context.lineWidth = 0.8
    context.stroke()
  }
  context.restore()

  // 3) 八十四法的名字
  context.save()
  for (let ringIndex = 0; ringIndex < nodes.length; ringIndex += 1) {
    const ringNodes = nodes[ringIndex]
    for (const node of ringNodes) {
      context.font = `${node.weight} ${node.font}px ${SERIF}`
      context.globalAlpha = node.opacity * fieldLight
      context.fillStyle = rgba(node.hue, 1)
      context.fillText(node.text, node.x, node.y)
    }
  }
  context.restore()

  context.restore()
}

function drawCup(
  context: CanvasRenderingContext2D,
  layout: Layout,
  reveal: number,
) {
  const paths = getCupPaths()
  const { centerX, centerY, radius } = layout
  const scale = (radius * 0.6) / 470

  context.save()
  context.translate(centerX, centerY)
  context.scale(scale, scale)
  context.translate(-500, -544)

  // 桌上的一圈落影，只在杯显的时候留着。
  context.save()
  context.globalAlpha = Math.max(0, 1 - reveal * 1.7) * 0.12
  context.fillStyle = '#314b3f'
  context.beginPath()
  context.ellipse(500, 790, 228, 18, 0, 0, TAU)
  context.fill()
  context.restore()

  // 釉色与茶色：杯明显时完整，杯隐去时只剩很淡的一层。
  context.save()
  context.globalAlpha = 1 - 0.94 * reveal
  const wash = context.createLinearGradient(280, 330, 700, 740)
  wash.addColorStop(0, 'rgba(123, 157, 139, 0.58)')
  wash.addColorStop(0.55, 'rgba(95, 130, 113, 0.48)')
  wash.addColorStop(1, 'rgba(70, 103, 88, 0.66)')
  context.fillStyle = wash
  context.fill(paths.silhouette)
  context.fillStyle = 'rgba(166, 141, 92, 0.28)'
  context.fill(paths.inner)

  context.save()
  context.clip(paths.silhouette)
  context.strokeStyle = 'rgba(255, 253, 242, 0.38)'
  context.lineWidth = 14
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(374, 458)
  context.quadraticCurveTo(342, 550, 392, 618)
  context.stroke()
  context.restore()
  context.restore()

  // 线：杯若隐若现时，这条线还留在那里。
  context.save()
  context.globalAlpha = 1 - 0.8 * reveal
  const mainLine = Math.max(1.35 / scale, 2.8)
  context.strokeStyle = '#1d2a24'
  context.lineWidth = mainLine
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (const path of [paths.rim, paths.body, paths.foot, paths.base]) {
    context.stroke(path)
  }
  context.strokeStyle = 'rgba(29, 42, 36, 0.68)'
  context.lineWidth = mainLine * 0.74
  for (const path of [paths.inner, paths.innerArc]) {
    context.stroke(path)
  }
  context.strokeStyle = 'rgba(45, 68, 58, 0.5)'
  context.lineWidth = mainLine * 0.68
  for (const path of paths.steam) {
    context.stroke(path)
  }
  context.restore()

  context.restore()
}

export default function Kong() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<HTMLElement>(null)
  const runtimeRef = useRef<Runtime | null>(null)
  if (runtimeRef.current === null) {
    const playing = !prefersReducedMotion()
    runtimeRef.current = {
      layout: null,
      reveal: 0,
      manualTarget: 0,
      autoTime: 0,
      playing,
    }
  }

  const [playing, setPlaying] = useState(
    () => !prefersReducedMotion(),
  )
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return
    const runtime = runtimeRef.current
    if (!runtime) return

    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    runtime.reveal = 0
    runtime.manualTarget = 0
    runtime.autoTime = 0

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

      if (runtime.playing) runtime.autoTime += delta
      const target = runtime.playing
        ? autoReveal(runtime.autoTime)
        : runtime.manualTarget
      runtime.reveal +=
        (target - runtime.reveal) *
        (1 - Math.exp((-delta / 1000) * 5))

      const layout = runtime.layout
      if (layout) {
        drawField(context, layout, runtime.reveal)
        drawCup(context, layout, runtime.reveal)
      }

      if (frameRef.current) {
        frameRef.current.dataset.reveal = runtime.reveal.toFixed(3)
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

  function toggleBreath() {
    const runtime = runtimeRef.current
    if (!runtime) return
    if (runtime.playing) {
      runtime.playing = false
      runtime.manualTarget = runtime.reveal
      setPlaying(false)
      setShowAll(runtime.reveal > 0.5)
      return
    }
    runtime.playing = true
    runtime.autoTime =
      runtime.reveal > 0.5 ? WORLD_HOLD_START_MS : 0
    setPlaying(true)
    setShowAll(false)
  }

  function toggleWorld() {
    const runtime = runtimeRef.current
    if (!runtime) return
    const next = !showAll
    runtime.playing = false
    runtime.manualTarget = next ? 1 : 0
    setPlaying(false)
    setShowAll(next)
  }

  return (
    <section
      ref={frameRef}
      className="kong"
      aria-labelledby="kong-title"
    >
      <canvas
        ref={canvasRef}
        className="kong-canvas"
        role="img"
        aria-label="一只茶盏在中央。杯明显时，周围八十四种条件若隐若现；杯隐去时，土、水、火、风、手、窑、雨、光、路、语言、你与我……整片万法显出来，像一张围绕杯子的曼荼罗。"
      />

      <div className="kong-top">
        <header className="kong-heading">
          <p className="kong-eyebrow">
            <span className="kong-eyebrow-rule" aria-hidden="true" />
            缘起 · 第三图
          </p>
          <h1 id="kong-title">一即一切</h1>
          <p className="kong-quote">
            万物有乎生而莫见其根，
            <br />
            有乎出而莫见其门。
          </p>
        </header>
      </div>

      <div className="kong-foot">
        <p className="kong-caption">
          <span className="kong-caption-kicker">一眼见万法</span>
          即此一杯，万法所成。
        </p>
        <div className="kong-actions">
          <p className="kong-hint">
            杯显，万法隐；杯隐，万法显。
          </p>
          <button
            type="button"
            className="kong-button"
            onClick={toggleBreath}
          >
            {playing ? '暂停呼吸' : '自动呼吸'}
          </button>
          <button
            type="button"
            className="kong-button"
            onClick={toggleWorld}
          >
            {showAll ? '回杯' : '看万法'}
          </button>
        </div>
      </div>
    </section>
  )
}
