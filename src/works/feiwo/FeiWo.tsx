import { useEffect, useRef, useState } from 'react'
import { BODY_PARTS } from './bodyParts'
import './FeiWo.css'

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
  spread: number
  manualTarget: number
  autoTime: number
  playing: boolean
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'
const INK = '#2b211c'

// 一次呼吸：合 → 分 → 合。
const HOLD_WHOLE_MS = 2600
const FADE_TO_PARTS_MS = 3600
const PARTS_HOLD_START_MS = HOLD_WHOLE_MS + FADE_TO_PARTS_MS
const PARTS_HOLD_MS = 5200
const FADE_TO_WHOLE_START_MS = PARTS_HOLD_START_MS + PARTS_HOLD_MS
const FADE_TO_WHOLE_MS = 3600
const CYCLE_MS =
  FADE_TO_WHOLE_START_MS + FADE_TO_WHOLE_MS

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
      centerY: height * 0.47,
      radius: Math.min(width * 0.27, height * 0.39),
    }
  }

  return {
    width,
    height,
    dpr,
    centerX: width / 2,
    centerY: height * 0.57,
    radius: Math.min(width * 0.455, height * 0.305),
  }
}

function autoSpread(time: number) {
  const local = ((time % CYCLE_MS) + CYCLE_MS) % CYCLE_MS
  if (local < HOLD_WHOLE_MS) return 0
  if (local < PARTS_HOLD_START_MS) {
    return smoothstep(HOLD_WHOLE_MS, PARTS_HOLD_START_MS, local)
  }
  if (local < FADE_TO_WHOLE_START_MS) return 1
  if (local < CYCLE_MS) {
    return (
      1 -
      smoothstep(
        FADE_TO_WHOLE_START_MS,
        FADE_TO_WHOLE_START_MS + FADE_TO_WHOLE_MS,
        local,
      )
    )
  }
  return 0
}

interface HumanPaths {
  torso: Path2D
  arm: Path2D
  head: Path2D
  neck: Path2D
  foot: Path2D
  collarbone: Path2D
}

let humanPaths: HumanPaths | null = null

function getHumanPaths(): HumanPaths {
  if (!humanPaths) {
    const torso = new Path2D()
    torso.moveTo(-70, -181)
    torso.bezierCurveTo(-76, -158, -65, -110, -56, -52)
    torso.bezierCurveTo(-51, -19, -53, 15, -61, 53)
    torso.bezierCurveTo(-64, 84, -63, 118, -57, 160)
    torso.bezierCurveTo(-52, 199, -51, 236, -45, 266)
    torso.quadraticCurveTo(-42, 270, -38, 266)
    torso.bezierCurveTo(-32, 238, -28, 220, -18, 198)
    torso.bezierCurveTo(-7, 177, -1, 160, 0, 134)
    torso.bezierCurveTo(1, 160, 7, 177, 18, 198)
    torso.bezierCurveTo(28, 220, 32, 238, 38, 266)
    torso.quadraticCurveTo(42, 270, 45, 266)
    torso.bezierCurveTo(51, 236, 52, 199, 57, 160)
    torso.bezierCurveTo(63, 118, 64, 84, 61, 53)
    torso.bezierCurveTo(53, 15, 51, -19, 56, -52)
    torso.bezierCurveTo(65, -110, 76, -158, 70, -181)
    torso.quadraticCurveTo(0, -196, -70, -181)
    torso.closePath()

    const arm = new Path2D()
    arm.moveTo(-69, -179)
    arm.bezierCurveTo(-91, -156, -98, -108, -93, -54)
    arm.bezierCurveTo(-90, -9, -82, 33, -76, 66)
    arm.bezierCurveTo(-74, 82, -67, 89, -60, 84)
    arm.bezierCurveTo(-55, 80, -58, 64, -61, 50)
    arm.bezierCurveTo(-66, 22, -65, -3, -66, -41)
    arm.bezierCurveTo(-67, -81, -61, -119, -56, -153)
    arm.bezierCurveTo(-54, -169, -62, -177, -69, -179)
    arm.closePath()

    const head = new Path2D()
    head.moveTo(0, -302)
    head.bezierCurveTo(22, -302, 36, -284, 36, -259)
    head.bezierCurveTo(36, -242, 30, -225, 19, -216)
    head.bezierCurveTo(12, -210, 6, -207, 0, -207)
    head.bezierCurveTo(-6, -207, -12, -210, -19, -216)
    head.bezierCurveTo(-30, -225, -36, -242, -36, -259)
    head.bezierCurveTo(-36, -284, -22, -302, 0, -302)
    head.closePath()

    const neck = new Path2D()
    neck.moveTo(-13, -216)
    neck.bezierCurveTo(-13, -200, -16, -188, -20, -181)
    neck.lineTo(20, -181)
    neck.bezierCurveTo(16, -188, 13, -200, 13, -216)
    neck.closePath()

    const foot = new Path2D()
    foot.moveTo(-51, 263)
    foot.quadraticCurveTo(-43, 266, -36, 266)
    foot.quadraticCurveTo(-27, 281, -41, 290)
    foot.quadraticCurveTo(-65, 289, -70, 280)
    foot.quadraticCurveTo(-68, 271, -51, 263)
    foot.closePath()

    const collarbone = new Path2D()
    collarbone.moveTo(-52, -151)
    collarbone.quadraticCurveTo(-26, -163, 0, -159)
    collarbone.quadraticCurveTo(26, -163, 52, -151)

    humanPaths = { torso, arm, head, neck, foot, collarbone }
  }
  return humanPaths
}

const BODY_SCALE_R = 1.36
const PART_SIZE_R = 0.19
const PARTS_RING_R = 0.84

function drawHumanBody(
  context: CanvasRenderingContext2D,
  layout: Layout,
  alpha: number,
  ghostAlpha: number,
) {
  if (alpha < 0.002 && ghostAlpha < 0.002) return
  const { centerX, centerY, radius } = layout
  const paths = getHumanPaths()
  const scale = (radius * BODY_SCALE_R) / 600
  const shallow = [-1, 1]

  if (alpha > 0.002) {
    context.save()
    context.translate(centerX, centerY)
    context.scale(scale, scale)
    context.globalAlpha = alpha
    context.lineJoin = 'round'
    context.lineCap = 'round'

    context.save()
    context.fillStyle = 'rgba(82, 57, 41, 0.1)'
    context.beginPath()
    context.ellipse(0, 305, 95, 13, 0, 0, TAU)
    context.fill()
    context.restore()

    const wash = context.createLinearGradient(-80, -300, 90, 300)
    wash.addColorStop(0, 'rgba(169, 126, 103, 0.22)')
    wash.addColorStop(0.5, 'rgba(207, 168, 141, 0.27)')
    wash.addColorStop(1, 'rgba(147, 103, 82, 0.17)')
    context.fillStyle = wash
    context.fill(paths.torso)
    context.fill(paths.neck)
    context.fill(paths.head)
    for (const side of shallow) {
      context.save()
      context.scale(side, 1)
      context.fill(paths.arm)
      context.fill(paths.foot)
      context.restore()
    }

    context.strokeStyle = INK
    context.lineWidth = Math.max(2.2, 1.7 / scale)
    context.stroke(paths.torso)
    context.stroke(paths.neck)
    context.stroke(paths.head)
    for (const side of shallow) {
      context.save()
      context.scale(side, 1)
      context.stroke(paths.arm)
      context.stroke(paths.foot)
      context.restore()
    }

    context.save()
    context.strokeStyle = 'rgba(43, 33, 28, 0.45)'
    context.lineWidth = context.lineWidth * 0.55
    context.stroke(paths.collarbone)
    context.beginPath()
    context.arc(0, 34, 1.6 / Math.max(scale, 0.2), 0, TAU)
    context.fillStyle = 'rgba(43, 33, 28, 0.45)'
    context.fill()
    context.restore()

    // 闭着眼的一张脸，给这个“人”一点体温。
    context.save()
    context.strokeStyle = 'rgba(43, 33, 28, 0.7)'
    context.lineWidth = 1.35 / scale
    for (const side of [-1, 1]) {
      context.beginPath()
      context.moveTo(side * 9, -262)
      context.quadraticCurveTo(side * 14, -258, side * 20, -261)
      context.stroke()
    }
    context.beginPath()
    context.moveTo(1, -253)
    context.quadraticCurveTo(3, -245, -2, -243)
    context.stroke()
    context.beginPath()
    context.moveTo(-7, -230)
    context.quadraticCurveTo(0, -226, 7, -230)
    context.stroke()
    context.restore()
    context.restore()
  }

  if (ghostAlpha > 0.002) {
    context.save()
    context.translate(centerX, centerY)
    context.scale(scale, scale)
    context.globalAlpha = ghostAlpha
    context.setLineDash([2.4, 7.5])
    context.lineWidth = Math.max(1.7, 1.05 / scale)
    context.strokeStyle = 'rgba(81, 61, 47, 0.8)'
    context.lineJoin = 'round'
    context.lineCap = 'round'
    context.stroke(paths.torso)
    context.stroke(paths.neck)
    context.stroke(paths.head)
    for (const side of shallow) {
      context.save()
      context.scale(side, 1)
      context.stroke(paths.arm)
      context.stroke(paths.foot)
      context.restore()
    }
    context.restore()
  }
}

function drawScene(
  context: CanvasRenderingContext2D,
  layout: Layout,
  spread: number,
) {
  const { centerX, centerY, radius, dpr, width, height } = layout
  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  context.clearRect(0, 0, width, height)

  // 一盏温光，像灯下的纸。
  const glow = context.createRadialGradient(
    centerX,
    centerY,
    radius * 0.04,
    centerX,
    centerY,
    radius * 1.55,
  )
  glow.addColorStop(0, 'rgba(255, 249, 234, 0.42)')
  glow.addColorStop(0.55, 'rgba(214, 190, 162, 0.12)')
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = glow
  context.fillRect(
    centerX - radius * 2,
    centerY - radius * 2,
    radius * 4,
    radius * 4,
  )

  const ringRadius = radius * PARTS_RING_R
  const partSize = radius * PART_SIZE_R
  const bodyScale = (radius * BODY_SCALE_R) / 600
  const labelSize = clamp(radius * 0.038, 10, 14)

  // 分的时候，淡淡一圈虚线把人形的空位圈出来；中间不设任何主体。
  const guideAlpha = smoothstep(0.16, 0.86, spread) * 0.22
  if (guideAlpha > 0.002) {
    context.save()
    context.setLineDash([1.4, 9])
    context.lineWidth = 0.9
    context.strokeStyle = `rgba(74, 52, 39, ${guideAlpha.toFixed(3)})`
    context.beginPath()
    context.arc(centerX, centerY, ringRadius, 0, TAU)
    context.stroke()
    context.restore()
  }

  const bodyAlpha = 1 - smoothstep(0.03, 0.45, spread)
  // 人形只在散开的中途留下一点虚线残影；全部分开时，正中间是空的。
  const ghostAlpha =
    smoothstep(0.42, 0.74, spread) *
    (1 - smoothstep(0.84, 0.99, spread)) *
    0.26
  drawHumanBody(context, layout, bodyAlpha, ghostAlpha)

  // 十九样身分从身体的原位慢慢散出，绕成一个没有主人的圆。
  context.save()
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineCap = 'round'
  context.lineJoin = 'round'
  for (let index = 0; index < BODY_PARTS.length; index += 1) {
    const part = BODY_PARTS[index]
    const count = BODY_PARTS.length
    const delay = (index / count) * 0.1
    const local = clamp((spread - delay) / (1 - delay), 0, 1)
    if (local <= 0.001) continue
    const eased = smoothstep(0, 1, local)
    const angle =
      -Math.PI / 2 + (index / count) * TAU
    const targetRadius =
      ringRadius * (1 + ((index % 3) - 1) * 0.012)
    const targetX = centerX + Math.cos(angle) * targetRadius
    const targetY = centerY + Math.sin(angle) * targetRadius
    const homeX = centerX + part.home[0] * bodyScale
    const homeY = centerY + part.home[1] * bodyScale
    const x = homeX + (targetX - homeX) * eased
    const y = homeY + (targetY - homeY) * eased

    const iconAlpha = smoothstep(0.015, 0.22, local)
    const iconSize = partSize * (0.76 + 0.24 * eased)
    if (iconAlpha > 0.002) {
      context.save()
      context.globalAlpha = iconAlpha
      context.translate(x, y)
      context.scale(iconSize / 100, iconSize / 100)
      part.draw(context)
      context.restore()
    }

    const labelAlpha = smoothstep(0.62, 0.93, local)
    if (labelAlpha > 0.002) {
      const labelDistance = partSize * 0.78
      context.save()
      context.globalAlpha = labelAlpha
      context.fillStyle = 'rgba(49, 36, 28, 0.94)'
      context.font = `600 ${labelSize}px ${SERIF}`
      context.fillText(
        part.label,
        targetX + Math.cos(angle) * labelDistance,
        targetY + Math.sin(angle) * labelDistance,
      )
      context.restore()
    }
  }
  context.restore()
}

export default function FeiWo() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const runtimeRef = useRef<Runtime | null>(null)
  if (runtimeRef.current === null) {
    runtimeRef.current = {
      layout: null,
      spread: 0,
      manualTarget: 0,
      autoTime: 0,
      playing: !prefersReducedMotion(),
    }
  }

  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [showParts, setShowParts] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const runtime = runtimeRef.current
    if (!canvas || !runtime) return
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = prefersReducedMotion()
    runtime.playing = !reduced
    runtime.spread = 0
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
        ? autoSpread(runtime.autoTime)
        : runtime.manualTarget
      runtime.spread +=
        (target - runtime.spread) *
        (1 - Math.exp((-delta / 1000) * 5))

      const layout = runtime.layout
      if (layout) drawScene(context, layout, runtime.spread)
      if (rootRef.current) {
        rootRef.current.dataset.spread = runtime.spread.toFixed(3)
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
      runtime.manualTarget = runtime.spread
      setPlaying(false)
      setShowParts(runtime.spread > 0.5)
      return
    }
    runtime.playing = true
    runtime.autoTime =
      runtime.spread > 0.5 ? PARTS_HOLD_START_MS : 0
    setPlaying(true)
    setShowParts(false)
  }

  function toggleParts() {
    const runtime = runtimeRef.current
    if (!runtime) return
    const next = !showParts
    runtime.playing = false
    runtime.manualTarget = next ? 1 : 0
    setPlaying(false)
    setShowParts(next)
  }

  return (
    <section
      ref={rootRef}
      className="feiwo"
      aria-labelledby="feiwo-title"
    >
      <canvas
        ref={canvasRef}
        className="feiwo-canvas"
        role="img"
        aria-label="一个安静的人形，慢慢散开成十九样身分：发、齿、泪、脑、皮、肉、汗、筋、骨、髓、心、血、肺、肝、胆、胃、肠、肾、脓。中间空着，随后又慢慢合回一个人形。"
      />

      <div className="feiwo-top">
        <header className="feiwo-heading">
          <p className="feiwo-eyebrow">
            <span className="feiwo-eyebrow-rule" aria-hidden="true" />
            缘起 · 第四图
          </p>
          <h1 id="feiwo-title">非我</h1>
          <p className="feiwo-quote">
            无我相、无人相、
            <br />
            无众生相、无寿者相。
          </p>
        </header>
      </div>

      <div className="feiwo-foot">
        <p className="feiwo-caption">
          <span className="feiwo-caption-kicker">身分</span>
          一一看来，无一是主。
        </p>
        <div className="feiwo-actions">
          <p className="feiwo-hint">
            合起来，是一个人；分开看，没有一件是主。
          </p>
          <button
            type="button"
            className="feiwo-button"
            onClick={toggleBreath}
          >
            {playing ? '暂停呼吸' : '自动呼吸'}
          </button>
          <button
            type="button"
            className="feiwo-button"
            onClick={toggleParts}
          >
            {showParts ? '合起来' : '分开看'}
          </button>
        </div>
      </div>
    </section>
  )
}
