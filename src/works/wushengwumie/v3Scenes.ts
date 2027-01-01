import { STATE_NAMES } from './scenes'
import {
  V2_CYCLE,
  V2_PHASE_STARTS,
  drawV2Segment,
  v2PhaseAt,
  v2PhaseProgress,
  wrapV2,
} from './v2Scenes'

export interface V3Layout {
  width: number
  height: number
  dpr: number
  wide: boolean
  world: { cx: number; groundY: number; scale: number }
  eye: { cx: number; cy: number; w: number; h: number }
  dot: { x: number; y: number; r: number }
  frame: { x: number; y: number; w: number; h: number; r: number }
  concept: { x: number; y: number; size: number }
}

export type V3ConceptKind = '生' | '灭' | '无' | '双'

interface V3ConceptEvent {
  time: number
  text: string
  kind: V3ConceptKind
  life: number
}

interface V3ConceptItem extends V3ConceptEvent {
  age: number
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  if (edge0 === edge1) return value < edge0 ? 0 : 1
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function seeded(index: number, seed: number) {
  const value = Math.sin(index * 127.1 + seed * 311.7 + 17.13) * 43758.5453
  return value - Math.floor(value)
}

interface Point {
  x: number
  y: number
}

function cubicPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number) {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  }
}

/** 沿贝塞儿曲线逐段描，粗细随参数变化 */
function strokeCubic(
  context: CanvasRenderingContext2D,
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  widthAt: (t: number) => number,
  from = 0,
  to = 1,
  steps = 36,
) {
  context.lineCap = 'round'
  let prev = cubicPoint(p0, p1, p2, p3, from)
  for (let index = 1; index <= steps; index += 1) {
    const t = from + ((to - from) * index) / steps
    const point = cubicPoint(p0, p1, p2, p3, t)
    context.lineWidth = widthAt(t)
    context.beginPath()
    context.moveTo(prev.x, prev.y)
    context.lineTo(point.x, point.y)
    context.stroke()
    prev = point
  }
}

/* --------------------------------------------------------------------------
   念：灭与生本是一件事，「树灭，材生」一起起，一起散
   -------------------------------------------------------------------------- */

const EVENTS: readonly V3ConceptEvent[] = V2_PHASE_STARTS.map(
  (start, phase) => {
    const end =
      phase < V2_PHASE_STARTS.length - 1
        ? V2_PHASE_STARTS[phase + 1]
        : V2_CYCLE
    return {
      time: start,
      text:
        phase < 7
          ? `${STATE_NAMES[phase]}灭，${STATE_NAMES[phase + 1]}生`
          : '无生无灭',
      kind: phase < 7 ? ('双' as const) : ('无' as const),
      life: (end - start) / 1000,
    }
  },
)

function conceptAlpha(age: number, life: number) {
  return (
    smoothstep(0, 0.75, age) *
    (1 - smoothstep(life - 1.35, life - 0.15, age))
  )
}

function conceptItemsAt(t: number) {
  const items: V3ConceptItem[] = []
  for (const event of EVENTS) {
    // 事件时刻以毫秒计，念的寿命以秒计
    const age = ((t - event.time + V2_CYCLE) % V2_CYCLE) / 1000
    if (age >= event.life) continue
    items.push({ ...event, age })
  }
  return items
}

/** 眼下正鲜明的那一念；念头未起、或已散尽时返回 null（只是「见」）。 */
export function v3ConceptAt(elapsed: number): {
  text: string
  kind: V3ConceptKind
} | null {
  const t = wrapV2(elapsed)
  for (const event of EVENTS) {
    const age = ((t - event.time + V2_CYCLE) % V2_CYCLE) / 1000
    if (age >= event.life) continue
    if (conceptAlpha(age, event.life) < 0.5) continue
    return { text: event.text, kind: event.kind }
  }
  return null
}

/* --------------------------------------------------------------------------
   布局：念头固定在眼睛左边；眼往右看，箭头指向焦点，
   两条虚线张开成视线范围，框住右边虚线框里的物
   -------------------------------------------------------------------------- */

export function computeV3Layout(
  width: number,
  height: number,
  dpr: number,
): V3Layout {
  const wide = width >= 900
  let contentLeft: number
  let margin: number
  let eyeW: number
  let dotGap: number
  let frameRight: number
  let gapRatio: number
  let frameAspect: number
  let size: number
  if (wide) {
    const contentWidth = Math.min(width, 1280)
    contentLeft = (width - contentWidth) / 2
    margin = contentLeft + 18
    size = Math.max(28, Math.min(contentWidth * 0.028, 38))
    eyeW = Math.min(contentWidth * 0.18, height * 0.3)
    dotGap = eyeW * 0.5
    frameRight = contentLeft + contentWidth * 0.95
    gapRatio = 0.3
    frameAspect = 0.78
  } else {
    contentLeft = 0
    margin = Math.max(12, width * 0.03)
    size = Math.max(15, Math.min(24, width * 0.036))
    eyeW = Math.min(width * 0.16, height * 0.14)
    dotGap = eyeW * 0.48
    frameRight = width - margin
    gapRatio = 0.28
    frameAspect = 1.18
  }

  // 念头固定在这一列，位于眼睛左边
  const textWidth = size * 1.04 * 5
  const eyeLeft = margin + textWidth + (wide ? 28 : 12)
  const eyeCx = eyeLeft + eyeW * 0.5
  const eyeCy = wide ? height * 0.54 : height * 0.6
  const eyeH = eyeW * 0.5
  const eye = { cx: eyeCx, cy: eyeCy, w: eyeW, h: eyeH }

  const dot = {
    x: eyeCx + eyeW * 0.5 + dotGap,
    y: eyeCy + eyeH * 0.1,
    r: Math.max(3.2, eyeW * 0.022),
  }

  const available = frameRight - dot.x
  const frameX = dot.x + available * gapRatio
  const frameW = frameRight - frameX
  const frameH = Math.min(
    frameW * frameAspect,
    wide ? height * 0.62 : height * 0.4,
  )
  const frameCy = eyeCy - eyeH * (wide ? 0.14 : 0.15)
  const frame = {
    x: frameX,
    y: frameCy - frameH / 2,
    w: frameW,
    h: frameH,
    r: Math.max(14, Math.min(frameW, frameH) * 0.09),
  }

  // 框里的一小片地：物在框里变
  const pad = Math.max(12, frameW * 0.055)
  const innerW = frameW - pad * 2
  const innerH = frameH - pad * 2
  const groundY = frame.y + frameH - pad - innerH * 0.12
  const scale = Math.min(
    innerW * 0.5,
    (groundY - (frame.y + pad) - innerH * 0.08) / 1.6,
  )
  const world = { cx: frame.x + frameW / 2, groundY, scale }

  const concept = { x: margin, y: eyeCy - eyeH * 0.06, size }

  return { width, height, dpr, wide, world, eye, dot, frame, concept }
}

/* --------------------------------------------------------------------------
   纸
   -------------------------------------------------------------------------- */

function drawPaper(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
) {
  const { width, height } = layout
  const paper = context.createLinearGradient(0, 0, 0, height)
  paper.addColorStop(0, '#f7f2e4')
  paper.addColorStop(0.56, '#f3efdd')
  paper.addColorStop(1, '#e6e5cf')
  context.fillStyle = paper
  context.fillRect(0, 0, width, height)

  const bloom = context.createRadialGradient(
    width * 0.72,
    height * 0.14,
    0,
    width * 0.72,
    height * 0.14,
    Math.max(width, height) * 0.82,
  )
  const breathe = 0.9 + 0.1 * Math.sin(elapsed * 0.0005)
  bloom.addColorStop(0, `rgba(255, 249, 228, ${(0.44 * breathe).toFixed(3)})`)
  bloom.addColorStop(0.5, 'rgba(255, 246, 218, 0.15)')
  bloom.addColorStop(1, 'rgba(255, 246, 218, 0)')
  context.fillStyle = bloom
  context.fillRect(0, 0, width, height)

  for (let index = 0; index < 110; index += 1) {
    const x = seeded(index + 11, 7) * width
    const y = seeded(index + 17, 13) * height
    const length = 3 + seeded(index + 3, 19) * 13
    const angle = (seeded(index + 29, 23) - 0.5) * 0.6
    context.strokeStyle = `rgba(111, 91, 59, ${(
      0.03 +
      seeded(index + 37, 31) * 0.06
    ).toFixed(3)})`
    context.lineWidth = 0.7 + seeded(index + 41, 43) * 0.7
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    context.stroke()
  }
}

/* --------------------------------------------------------------------------
   所见：虚线框里的一小片地，物在框里变
   -------------------------------------------------------------------------- */

function drawGrassTuft(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number,
  seed: number,
) {
  context.save()
  context.strokeStyle = 'rgba(86, 91, 58, 0.5)'
  context.lineCap = 'round'
  for (let index = 0; index < 4; index += 1) {
    const sway = Math.sin(elapsed * 0.0008 + seed + index * 1.7) * size * 0.2
    const height = size * (0.55 + seeded(seed + index, 17) * 0.6)
    context.lineWidth = Math.max(1, size * 0.045)
    context.beginPath()
    context.moveTo(x, y)
    context.quadraticCurveTo(
      x + (index - 1.5) * size * 0.12,
      y - height * 0.55,
      x + (index - 1.5) * size * 0.25 + sway,
      y - height,
    )
    context.stroke()
  }
  context.restore()
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  context.beginPath()
  context.moveTo(x + r, y)
  context.lineTo(x + w - r, y)
  context.arcTo(x + w, y, x + w, y + r, r)
  context.lineTo(x + w, y + h - r)
  context.arcTo(x + w, y + h, x + w - r, y + h, r)
  context.lineTo(x + r, y + h)
  context.arcTo(x, y + h, x, y + h - r, r)
  context.lineTo(x, y + r)
  context.arcTo(x, y, x + r, y, r)
  context.closePath()
}

function drawWorldStage(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
) {
  const { cx, groundY, scale } = layout.world
  const { frame } = layout
  const left = frame.x + frame.w * 0.045
  const right = frame.x + frame.w * 0.955

  const hill = context.createLinearGradient(
    0,
    groundY - scale * 0.72,
    0,
    groundY,
  )
  hill.addColorStop(0, 'rgba(120, 132, 108, 0)')
  hill.addColorStop(0.55, 'rgba(120, 132, 108, 0.12)')
  hill.addColorStop(1, 'rgba(120, 132, 108, 0.22)')
  context.save()
  context.fillStyle = hill
  context.beginPath()
  context.moveTo(left, groundY)
  const span = right - left
  context.quadraticCurveTo(
    left + span * 0.2,
    groundY - scale * 0.46,
    left + span * 0.4,
    groundY,
  )
  context.quadraticCurveTo(
    left + span * 0.58,
    groundY - scale * 0.64,
    left + span * 0.78,
    groundY,
  )
  context.quadraticCurveTo(
    left + span * 0.9,
    groundY - scale * 0.3,
    right,
    groundY,
  )
  context.closePath()
  context.fill()
  context.restore()

  context.save()
  context.translate(cx, groundY)
  context.scale(1, 0.5)
  const pool = context.createRadialGradient(0, 0, 0, 0, 0, scale * 2.2)
  pool.addColorStop(0, 'rgba(146, 152, 121, 0.42)')
  pool.addColorStop(0.5, 'rgba(150, 156, 128, 0.2)')
  pool.addColorStop(1, 'rgba(150, 156, 128, 0)')
  context.fillStyle = pool
  context.beginPath()
  context.arc(0, 0, scale * 2.2, 0, TAU)
  context.fill()
  context.restore()

  context.save()
  const fade = context.createLinearGradient(left, 0, right, 0)
  fade.addColorStop(0, 'rgba(92, 86, 58, 0)')
  fade.addColorStop(0.22, 'rgba(92, 86, 58, 0.4)')
  fade.addColorStop(0.78, 'rgba(92, 86, 58, 0.4)')
  fade.addColorStop(1, 'rgba(92, 86, 58, 0)')
  context.strokeStyle = fade
  context.lineWidth = 1.1
  context.beginPath()
  for (let x = left; x <= right; x += 12) {
    const y =
      groundY + Math.sin(x * 0.008 + 0.7) * 1.1 + Math.sin(x * 0.021) * 0.6
    if (x === left) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.stroke()
  const fade2 = context.createLinearGradient(left, 0, right, 0)
  fade2.addColorStop(0, 'rgba(92, 86, 58, 0)')
  fade2.addColorStop(0.26, 'rgba(92, 86, 58, 0.14)')
  fade2.addColorStop(0.74, 'rgba(92, 86, 58, 0.14)')
  fade2.addColorStop(1, 'rgba(92, 86, 58, 0)')
  context.strokeStyle = fade2
  context.lineWidth = 0.8
  context.beginPath()
  context.moveTo(left, groundY + 4)
  context.lineTo(right, groundY + 4)
  context.stroke()
  context.restore()

  const grassSize = scale * 0.11
  drawGrassTuft(context, cx - scale * 0.96, groundY, grassSize, elapsed, 3)
  drawGrassTuft(context, cx - scale * 0.88, groundY + 2, grassSize * 0.7, elapsed, 8)
  drawGrassTuft(context, cx + scale * 0.88, groundY + 1, grassSize * 0.8, elapsed, 5)
  drawGrassTuft(context, cx + scale * 0.98, groundY + 2, grassSize * 0.7, elapsed, 12)
  drawGrassTuft(context, cx - scale * 0.58, groundY + 5, grassSize * 0.5, elapsed, 21)
  drawGrassTuft(context, cx + scale * 0.66, groundY + 4, grassSize * 0.55, elapsed, 17)

  context.save()
  context.translate(cx, groundY + 4)
  context.scale(1, 0.19)
  const shadow = context.createRadialGradient(0, 0, 0, 0, 0, scale * 0.96)
  shadow.addColorStop(0, 'rgba(73, 53, 32, 0.24)')
  shadow.addColorStop(0.62, 'rgba(73, 53, 32, 0.09)')
  shadow.addColorStop(1, 'rgba(73, 53, 32, 0)')
  context.fillStyle = shadow
  context.beginPath()
  context.arc(0, 0, scale * 0.96, 0, TAU)
  context.fill()
  context.restore()
}

function drawFrameView(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
  phase: number,
  progress: number,
) {
  const { frame, world } = layout
  context.save()
  roundedRect(context, frame.x, frame.y, frame.w, frame.h, frame.r)
  context.clip()

  const inner = context.createLinearGradient(0, frame.y, 0, frame.y + frame.h)
  inner.addColorStop(0, 'rgba(255, 253, 245, 0.55)')
  inner.addColorStop(1, 'rgba(244, 240, 224, 0.35)')
  context.fillStyle = inner
  context.fillRect(frame.x, frame.y, frame.w, frame.h)

  drawWorldStage(context, layout, elapsed)

  context.save()
  context.translate(world.cx, world.groundY)
  context.scale(world.scale, world.scale)
  drawV2Segment(context, elapsed, phase, progress)
  context.restore()
  context.restore()
}

function drawFrame(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
  pulse: number,
) {
  const { frame } = layout
  const dash = Math.max(5, Math.min(11, frame.w * 0.028))
  context.save()
  context.strokeStyle = `rgba(78, 64, 44, ${(0.56 + 0.16 * pulse).toFixed(3)})`
  context.lineWidth = Math.max(1.2, Math.min(1.9, frame.w * 0.005))
  context.setLineDash([dash, dash * 0.82])
  context.lineDashOffset = -((elapsed * 0.008) % (dash * 1.82))
  roundedRect(context, frame.x, frame.y, frame.w, frame.h, frame.r)
  context.stroke()
  context.restore()
}

function drawSight(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
  pulse: number,
) {
  const { dot, frame } = layout
  const inset = frame.r * 0.3
  const ends = [
    { x: frame.x + inset, y: frame.y + inset },
    { x: frame.x + inset, y: frame.y + frame.h - inset },
  ]
  const dash = Math.max(4, Math.min(10, frame.w * 0.024))
  context.save()
  context.strokeStyle = `rgba(78, 64, 44, ${(0.5 + 0.18 * pulse).toFixed(3)})`
  context.lineWidth = Math.max(1.1, Math.min(1.8, frame.w * 0.005))
  context.setLineDash([dash, dash * 0.85])
  context.lineDashOffset = -((elapsed * 0.01) % (dash * 1.85))
  for (const end of ends) {
    const dx = end.x - dot.x
    const dy = end.y - dot.y
    const length = Math.max(1, Math.hypot(dx, dy))
    const ux = dx / length
    const uy = dy / length
    context.beginPath()
    context.moveTo(dot.x + ux * (dot.r + 5), dot.y + uy * (dot.r + 5))
    context.lineTo(end.x - ux * 2, end.y - uy * 2)
    context.stroke()
  }
  context.restore()
}

function drawArrow(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
  pulse: number,
) {
  const { eye, dot } = layout
  const eyeTip = eye.cx + eye.w * 0.5
  const space = Math.max(24, dot.x - eyeTip)
  const x0 = eyeTip + space * 0.14
  const x1 = dot.x - dot.r - space * 0.16
  const y = dot.y
  const length = x1 - x0
  if (length < 10) return
  const width = Math.max(1.4, Math.min(2.4, eye.w * 0.014))
  const head = Math.min(10, Math.max(5, length * 0.26))

  context.save()
  context.strokeStyle = 'rgba(54, 44, 32, 0.82)'
  context.fillStyle = 'rgba(247, 242, 228, 0.92)'
  context.lineWidth = width
  context.lineCap = 'round'
  context.lineJoin = 'round'

  context.beginPath()
  context.moveTo(x0, y + Math.sin(elapsed * 0.0012) * 0.6)
  context.quadraticCurveTo((x0 + x1) / 2, y - 1.4, x1, y)
  context.stroke()
  context.beginPath()
  context.moveTo(x1 - head, y - head * 0.7)
  context.lineTo(x1, y)
  context.lineTo(x1 - head, y + head * 0.7)
  context.stroke()

  context.beginPath()
  context.arc(dot.x, dot.y, dot.r * (1 + 0.12 * pulse), 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(54, 44, 32, 0.8)'
  context.stroke()
  context.restore()
}

/* --------------------------------------------------------------------------
   一只眼：照着示意画——墨线、右偏的虹膜、实黑瞳，往右看
   -------------------------------------------------------------------------- */

function drawEye(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
) {
  const { cx, cy, w: W, h: H } = layout.eye
  const halfW = W / 2

  // 眨眼：慢慢睁着，偶尔一眨
  const local = (elapsed + 900) % 8400
  let blink = 0
  if (local < 340) {
    blink =
      local < 120 ? smoothstep(0, 120, local) : 1 - smoothstep(170, 340, local)
  }
  const open = 1 - 0.95 * blink
  const ink = 'rgba(38, 32, 25, 0.96)'

  // 眉：一笔重墨，两头尖，上方一道细线
  context.save()
  context.strokeStyle = ink
  const browBase = Math.max(2.4, W * 0.058)
  strokeCubic(
    context,
    { x: cx - halfW * 1.02, y: cy - H * 0.5 },
    { x: cx - halfW * 0.58, y: cy - H * 1.28 },
    { x: cx + halfW * 0.18, y: cy - H * 1.22 },
    { x: cx + halfW * 0.9, y: cy - H * 0.86 },
    (t) => browBase * (0.14 + 0.86 * Math.pow(Math.sin(Math.PI * t), 0.6)),
  )
  context.strokeStyle = 'rgba(48, 40, 30, 0.38)'
  context.lineWidth = Math.max(0.9, W * 0.006)
  context.beginPath()
  context.moveTo(cx - halfW * 0.9, cy - H * 0.62)
  context.bezierCurveTo(
    cx - halfW * 0.5,
    cy - H * 1.36,
    cx + halfW * 0.2,
    cy - H * 1.3,
    cx + halfW * 0.82,
    cy - H * 0.94,
  )
  context.stroke()
  context.restore()

  // 睑裂：左眼角略提，右眼角略沉
  const L = { x: cx - halfW, y: cy - H * 0.08 }
  const R = { x: cx + halfW * 0.96, y: cy + H * 0.06 }
  const U1 = { x: cx - halfW * 0.55, y: cy - H * 0.62 * open }
  const U2 = { x: cx + halfW * 0.42, y: cy - H * 0.52 * open }
  const L1 = { x: cx + halfW * 0.4, y: cy + H * 0.56 * open }
  const L2 = { x: cx - halfW * 0.5, y: cy + H * 0.48 * open }

  const aperture = new Path2D()
  aperture.moveTo(L.x, L.y)
  aperture.bezierCurveTo(U1.x, U1.y, U2.x, U2.y, R.x, R.y)
  aperture.bezierCurveTo(L1.x, L1.y, L2.x, L2.y, L.x, L.y)
  aperture.closePath()

  // 眼白、右偏的虹膜与实黑瞳，都在睑裂里
  context.save()
  context.clip(aperture)

  context.fillStyle = '#faf7ed'
  context.fillRect(cx - halfW, cy - H * 1.4, W * 1.2, H * 2.8)

  const r = W * 0.235
  const ix = cx + W * 0.25
  const iy = cy + H * 0.02

  context.strokeStyle = ink
  context.lineWidth = Math.max(1.3, W * 0.012)
  context.beginPath()
  context.arc(ix, iy, r, 0, TAU)
  context.stroke()

  const px = ix + r * 0.3
  const py = iy - r * 0.12
  const pr = r * 0.5
  context.fillStyle = '#211b15'
  context.beginPath()
  context.arc(px, py, pr, 0, TAU)
  context.fill()

  context.fillStyle = '#faf7ed'
  context.beginPath()
  context.arc(px - pr * 0.42, py - pr * 0.42, pr * 0.22, 0, TAU)
  context.fill()

  if (open < 0.16) {
    context.strokeStyle = ink
    context.lineWidth = Math.max(2, W * 0.036)
    context.lineCap = 'round'
    context.beginPath()
    context.moveTo(L.x, L.y)
    context.quadraticCurveTo(cx, cy + H * 0.16, R.x, R.y)
    context.stroke()
  }
  context.restore()

  // 眼睑与睫
  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'

  // 上睑：重墨一笔，中段厚、两头细
  context.strokeStyle = ink
  const lidBase = Math.max(2.4, W * 0.06)
  strokeCubic(context, L, U1, U2, R, (t) =>
    lidBase * (0.14 + 0.86 * Math.pow(Math.sin(Math.PI * t), 0.55)),
  )

  // 上睑之上的一道眼窝折线
  if (open > 0.18) {
    context.strokeStyle = `rgba(48, 40, 30, ${(
      0.55 * smoothstep(0.18, 0.6, open)
    ).toFixed(3)})`
    context.lineWidth = Math.max(1, W * 0.009)
    context.beginPath()
    context.moveTo(L.x + W * 0.05, L.y - H * 0.16 * open)
    context.bezierCurveTo(
      cx - halfW * 0.55,
      cy - H * 0.72 * open,
      cx + halfW * 0.05,
      cy - H * 0.82 * open,
      cx + halfW * 0.36,
      cy - H * 0.62 * open,
    )
    context.stroke()
  }

  // 下睑：细墨一笔，左端留断
  context.strokeStyle = ink
  const lowerBase = Math.max(1.2, W * 0.012)
  strokeCubic(
    context,
    R,
    L1,
    L2,
    L,
    (t) => lowerBase * (0.6 + 0.4 * Math.sin(Math.PI * t)),
    0,
    0.86,
  )

  // 右眼角两笔睫，向上挑出
  if (open > 0.3) {
    context.strokeStyle = ink
    context.lineWidth = Math.max(1.3, W * 0.013)
    context.beginPath()
    context.moveTo(cx + halfW * 0.56, cy - H * 0.5 * open)
    context.quadraticCurveTo(
      cx + halfW * 0.64,
      cy - H * 0.78 * open,
      cx + halfW * 0.58,
      cy - H * 1.02 * open,
    )
    context.stroke()
    context.beginPath()
    context.moveTo(cx + halfW * 0.7, cy - H * 0.3 * open)
    context.quadraticCurveTo(
      cx + halfW * 0.86,
      cy - H * 0.46 * open,
      cx + halfW * 1.06,
      cy - H * 0.48 * open,
    )
    context.stroke()
  }

  context.restore()
}

/* --------------------------------------------------------------------------
   念：固定在眼睛左边那一个位置，只随相转淡入淡出，不位移
   -------------------------------------------------------------------------- */

function drawConcept(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  item: V3ConceptItem,
) {
  const { text, kind, age, life } = item
  const alpha = conceptAlpha(age, life)
  if (alpha <= 0.004) return
  const { x, y, size } = layout.concept
  const chars = Array.from(text)
  const glyph = size * 1.04

  context.save()
  context.globalAlpha *= alpha
  context.font = `500 ${size}px ${SERIF}`
  context.textAlign = 'left'
  context.textBaseline = 'middle'
  for (let index = 0; index < chars.length; index += 1) {
    const ch = chars[index]
    context.fillStyle =
      kind !== '无' && ch === '灭'
        ? 'rgba(171, 72, 52, 0.96)'
        : kind !== '无' && ch === '生'
          ? 'rgba(77, 108, 77, 0.96)'
          : 'rgba(56, 48, 36, 0.92)'
    context.fillText(ch, x + glyph * index, y)
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   一帧
   -------------------------------------------------------------------------- */

export function drawV3Scene(
  context: CanvasRenderingContext2D,
  layout: V3Layout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)

  const t = wrapV2(elapsed)
  const phase = v2PhaseAt(t)
  const p = v2PhaseProgress(t, phase)

  const items = conceptItemsAt(t)
  let newestAge = Infinity
  for (const item of items) newestAge = Math.min(newestAge, item.age)
  const pulse = newestAge === Infinity ? 0 : 1 - smoothstep(0, 0.9, newestAge)

  drawPaper(context, layout, elapsed)

  // 念头固定在眼睛左边
  for (const item of items) drawConcept(context, layout, item)

  // 眼往右看：虚线框里物在变，两条虚线张开成视线范围
  drawFrameView(context, layout, elapsed, phase, p)
  drawFrame(context, layout, elapsed, pulse)
  drawSight(context, layout, elapsed, pulse)
  drawArrow(context, layout, elapsed, pulse)
  drawEye(context, layout, elapsed)
}
