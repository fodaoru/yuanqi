export interface WudeLayout {
  width: number
  height: number
  dpr: number
  wide: boolean
  centerX: number
  centerY: number
  radius: number
}

/** 得 → 失 → 天下 → 无得无失 */
export const PHASE_STARTS = [0, 7500, 16500, 26500] as const

export function phaseAt(elapsed: number) {
  if (elapsed < PHASE_STARTS[1]) return 0
  if (elapsed < PHASE_STARTS[2]) return 1
  if (elapsed < PHASE_STARTS[3]) return 2
  return 3
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'
const OUTSIDE_OFFSET = 1.72
const WIDE_OUTSIDE_OFFSET = 2.25
const REVEALED_ZOOM = 0.58

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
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

/**
 * 器物离小框中心的距离，单位是小框的半边长。
 * 0 = 正落在框里；1 = 中心刚到框边；偏移 > 1 = 出了框。
 */
function potOffsetAt(elapsed: number, wide = false) {
  const travel = wide ? WIDE_OUTSIDE_OFFSET : OUTSIDE_OFFSET
  if (elapsed < PHASE_STARTS[2]) {
    if (elapsed < PHASE_STARTS[1]) return 0
    return travel * smoothstep(0, 4200, elapsed - PHASE_STARTS[1])
  }
  if (elapsed < PHASE_STARTS[3]) return travel
  // 到了「无得无失」，壶慢慢在小框内外来回，但始终没有出过天下。
  return travel * Math.cos(((elapsed - PHASE_STARTS[3]) / 18000) * TAU)
}

/** 众人眼下的判语：中心还在小框里，就是「得」；出了小框，就是「失」。 */
export function wudeVerdictAt(elapsed: number, wide = false): '得' | '失' {
  return Math.abs(potOffsetAt(elapsed, wide)) < 1 ? '得' : '失'
}

export function computeWudeLayout(
  width: number,
  height: number,
  dpr: number,
): WudeLayout {
  const wide = width >= 900

  return {
    width,
    height,
    dpr,
    wide,
    centerX: width / 2,
    centerY: height * 0.55,
    radius: wide
      ? Math.min(width * 0.115, height * 0.225)
      : Math.min(width * 0.2, height * 0.19),
  }
}

/* --------------------------------------------------------------------------
   夜空、星、月与静水
   -------------------------------------------------------------------------- */

function drawNightSky(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  const { width, height } = layout
  // 纸色留给页面本身；这里只压一层很淡的青墨，夜色像从纸上洇出来。
  const sky = context.createLinearGradient(0, 0, 0, height * 0.58)
  sky.addColorStop(0, 'rgba(83, 102, 96, 0.1)')
  sky.addColorStop(0.55, 'rgba(107, 118, 100, 0.05)')
  sky.addColorStop(1, 'rgba(107, 118, 100, 0)')
  context.fillStyle = sky
  context.fillRect(0, 0, width, height * 0.58)

  context.save()
  for (let index = 0; index < 52; index += 1) {
    const x = seeded(index + 1, 7) * width
    const y = seeded(index + 2, 13) * height * 0.42
    const radius = 0.35 + seeded(index + 7, 19) * 0.8
    const twinkle =
      0.7 + 0.3 * Math.sin(elapsed * 0.0007 + index * 1.31)
    const alpha =
      (0.07 + seeded(index + 3, 29) * 0.16) * twinkle
    context.fillStyle = `rgba(73, 80, 67, ${alpha.toFixed(3)})`
    context.beginPath()
    context.arc(x, y, radius, 0, TAU)
    context.fill()
  }

  for (let index = 0; index < 4; index += 1) {
    const x = seeded(index + 41, 5) * width
    const y = seeded(index + 43, 11) * height * 0.38
    const twinkle =
      0.55 + 0.45 * Math.sin(elapsed * 0.0008 + index * 2.1)
    context.strokeStyle = `rgba(73, 80, 67, ${(0.18 * twinkle).toFixed(3)})`
    context.lineWidth = 1
    context.beginPath()
    context.moveTo(x - 5, y)
    context.lineTo(x + 5, y)
    context.moveTo(x, y - 5)
    context.lineTo(x, y + 5)
    context.stroke()
  }
  context.restore()
}

function drawMoon(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  const { width, height } = layout
  const x = width * 0.8
  const y = height * 0.18
  const r = Math.max(20, Math.min(width, height) * 0.05)
  const glow = context.createRadialGradient(x, y, r * 0.2, x, y, r * 5.2)
  glow.addColorStop(0, 'rgba(204, 163, 103, 0.26)')
  glow.addColorStop(0.32, 'rgba(204, 163, 103, 0.11)')
  glow.addColorStop(1, 'rgba(204, 163, 103, 0)')
  context.fillStyle = glow
  context.fillRect(x - r * 6, y - r * 6, r * 12, r * 12)

  context.save()
  context.beginPath()
  context.arc(x, y, r, 0, TAU)
  const moon = context.createRadialGradient(
    x - r * 0.3,
    y - r * 0.32,
    r * 0.12,
    x,
    y,
    r,
  )
  moon.addColorStop(0, '#fcf4e1')
  moon.addColorStop(0.65, '#ebd5ad')
  moon.addColorStop(1, '#cbaa79')
  context.fillStyle = moon
  context.fill()
  context.strokeStyle = 'rgba(125, 95, 56, 0.42)'
  context.lineWidth = 1.1
  context.stroke()

  context.strokeStyle = 'rgba(93, 91, 74, 0.2)'
  context.lineWidth = 1.4
  context.beginPath()
  context.moveTo(x - r * 2.2, y + r * 0.32)
  context.quadraticCurveTo(x - r * 1.1, y + r * 0.2, x - r * 0.2, y + r * 0.36)
  context.stroke()
  context.beginPath()
  context.moveTo(x - r * 0.85, y + r * 0.95)
  context.quadraticCurveTo(x + r * 0.1, y + r * 0.84, x + r * 1.1, y + r * 0.95)
  context.stroke()
  context.restore()

  const twinkle = 0.65 + 0.2 * Math.sin(elapsed * 0.0004)
  context.fillStyle = `rgba(255, 249, 226, ${(0.28 * twinkle).toFixed(3)})`
  context.beginPath()
  context.arc(x, y, r * 1.035, 0, TAU)
  context.fill()
}

function drawStillLake(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  const { width: w, height: h } = layout
  const horizon = h * 0.48

  // 远岸：淡淡两重山影，只作夜的尺度
  const back = new Path2D()
  back.moveTo(-0.04 * w, horizon)
  const backProfile = [
    [0.05, 0.014],
    [0.11, 0.038],
    [0.16, 0.02],
    [0.23, 0.048],
    [0.3, 0.026],
    [0.38, 0.056],
    [0.45, 0.03],
    [0.53, 0.062],
    [0.62, 0.032],
    [0.69, 0.054],
    [0.76, 0.025],
    [0.84, 0.048],
    [0.92, 0.026],
    [1.02, 0.014],
  ]
  for (const [x, y] of backProfile) back.lineTo(x * w, horizon - y * h)
  back.lineTo(1.04 * w, horizon)
  back.closePath()
  context.fillStyle = 'rgba(106, 122, 106, 0.25)'
  context.fill(back)

  const front = new Path2D()
  front.moveTo(-0.04 * w, horizon)
  const frontProfile = [
    [0.08, 0.006],
    [0.13, 0.025],
    [0.2, 0.011],
    [0.28, 0.032],
    [0.36, 0.015],
    [0.44, 0.038],
    [0.52, 0.012],
    [0.6, 0.03],
    [0.68, 0.014],
    [0.77, 0.035],
    [0.85, 0.014],
    [0.92, 0.021],
    [1.02, 0.006],
  ]
  for (const [x, y] of frontProfile) front.lineTo(x * w, horizon - y * h)
  front.lineTo(1.04 * w, horizon)
  front.closePath()
  context.fillStyle = 'rgba(87, 105, 92, 0.43)'
  context.fill(front)

  // 水面
  const water = context.createLinearGradient(0, horizon, 0, h)
  water.addColorStop(0, 'rgba(170, 192, 181, 0.54)')
  water.addColorStop(0.36, 'rgba(143, 170, 159, 0.58)')
  water.addColorStop(1, 'rgba(111, 143, 134, 0.7)')
  context.fillStyle = water
  context.fillRect(0, horizon, w, h - horizon + 1)

  // 月在水里的光
  const mx = w * 0.8
  context.save()
  const moonColumn = context.createLinearGradient(0, horizon, 0, h)
  moonColumn.addColorStop(0, 'rgba(207, 170, 111, 0.17)')
  moonColumn.addColorStop(1, 'rgba(207, 170, 111, 0)')
  context.fillStyle = moonColumn
  context.beginPath()
  context.ellipse(mx, horizon + 0.1 * h, w * 0.036, 0.13 * h, 0, 0, TAU)
  context.fill()
  context.restore()

  context.save()
  for (let index = 0; index < 7; index += 1) {
    const y = horizon + 0.024 * h + index * 0.025 * h
    const lineWidth = w * (0.029 - index * 0.0021) + 3
    const alpha =
      (0.25 - index * 0.025) *
      (0.72 + 0.28 * Math.sin(elapsed * 0.0009 + index * 1.1))
    context.fillStyle = `rgba(231, 205, 153, ${Math.max(0, alpha).toFixed(3)})`
    context.beginPath()
    context.ellipse(
      mx + Math.sin(elapsed * 0.0006 + index) * 4,
      y,
      lineWidth,
      1.3,
      0,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()

  // 水纹
  context.save()
  context.lineCap = 'round'
  for (let index = 0; index < 24; index += 1) {
    const y = horizon + (0.018 + seeded(index + 8, 17) * 0.31) * h
    const x = seeded(index + 4, 21) * w
    const length = w * (0.025 + seeded(index + 22, 29) * 0.13)
    const alpha = 0.06 + seeded(index + 35, 41) * 0.13
    context.strokeStyle = `rgba(63, 94, 88, ${alpha.toFixed(3)})`
    context.lineWidth = 0.8 + seeded(index + 45, 9) * 0.8
    context.beginPath()
    context.moveTo(x, y)
    context.quadraticCurveTo(
      x + length * 0.5,
      y - 2 + Math.sin(elapsed * 0.001 + index) * 2,
      x + length,
      y,
    )
    context.stroke()
  }
  context.restore()

  // 前景芦草
  context.save()
  context.strokeStyle = 'rgba(47, 52, 43, 0.64)'
  context.lineCap = 'round'
  for (let index = 0; index < 7; index += 1) {
    for (const side of [-1, 1]) {
      const baseX =
        w * 0.5 + side * w * (0.43 + index * 0.019)
      const height = h * (0.055 + seeded(index + 4, side + 7) * 0.065)
      const bend = Math.sin(elapsed * 0.0006 + index + side) * 7
      context.lineWidth = 1.2 + seeded(index + 3, side + 11) * 0.7
      context.beginPath()
      context.moveTo(baseX, h * 1.01)
      context.quadraticCurveTo(
        baseX + bend * 0.4,
        h * 1.01 - height * 0.6,
        baseX + bend + side * w * 0.012,
        h * 1.01 - height,
      )
      context.stroke()
    }
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   紫砂壶
   -------------------------------------------------------------------------- */

function drawPotRipples(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number,
  alpha: number,
) {
  context.save()
  for (let index = 0; index < 4; index += 1) {
    const cy = y + size * (0.46 + index * 0.027)
    const rx = size * (0.46 + index * 0.15)
    const ry = size * (0.07 + index * 0.01)
    const strength = alpha * (0.28 - index * 0.055)
    context.strokeStyle = `rgba(66, 101, 93, ${Math.max(0, strength).toFixed(3)})`
    context.lineWidth = Math.max(1, size * 0.008)
    context.beginPath()
    context.ellipse(
      x + Math.sin(elapsed * 0.0008 + index) * size * 0.012,
      cy,
      rx,
      ry,
      0,
      0,
      TAU,
    )
    context.stroke()
  }
  context.restore()
}

function drawPot(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number,
  tilt: number,
) {
  const bob = Math.sin(elapsed * 0.00105) * 0.014

  context.save()
  context.translate(x, y + size * bob)
  context.rotate(tilt)
  context.scale(size, size)
  context.lineJoin = 'round'
  context.lineCap = 'round'

  // 壶把：先画在壶身后，壶身会压住两端的接点
  context.strokeStyle = '#3b2117'
  context.lineWidth = 0.095
  context.beginPath()
  context.moveTo(-0.27, -0.14)
  context.bezierCurveTo(-0.64, -0.25, -0.74, 0.16, -0.33, 0.27)
  context.stroke()
  context.strokeStyle = 'rgba(198, 136, 86, 0.5)'
  context.lineWidth = 0.026
  context.beginPath()
  context.moveTo(-0.35, -0.115)
  context.bezierCurveTo(-0.58, -0.14, -0.65, 0.08, -0.47, 0.19)
  context.stroke()

  // 壶嘴
  const spout = context.createLinearGradient(0.24, -0.3, 0.72, -0.2)
  spout.addColorStop(0, '#6f402a')
  spout.addColorStop(0.5, '#965b3a')
  spout.addColorStop(1, '#603620')
  context.fillStyle = spout
  context.beginPath()
  context.moveTo(0.31, -0.14)
  context.bezierCurveTo(0.46, -0.18, 0.55, -0.38, 0.72, -0.36)
  context.lineTo(0.755, -0.295)
  context.bezierCurveTo(0.6, -0.28, 0.53, -0.01, 0.38, 0.06)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(27, 15, 11, 0.62)'
  context.lineWidth = 0.019
  context.stroke()
  context.save()
  context.translate(0.744, -0.329)
  context.rotate(-0.22)
  context.fillStyle = '#2a1912'
  context.beginPath()
  context.ellipse(0, 0, 0.034, 0.013, 0, 0, TAU)
  context.fill()
  context.restore()

  // 壶身
  const body = new Path2D()
  body.moveTo(-0.24, -0.19)
  body.bezierCurveTo(-0.58, -0.02, -0.5, 0.34, -0.3, 0.44)
  body.bezierCurveTo(-0.16, 0.52, 0.2, 0.52, 0.37, 0.4)
  body.bezierCurveTo(0.56, 0.25, 0.5, -0.05, 0.25, -0.19)
  body.closePath()
  const bodyFill = context.createLinearGradient(-0.5, 0.2, 0.58, -0.05)
  bodyFill.addColorStop(0, '#3d2016')
  bodyFill.addColorStop(0.32, '#643823')
  bodyFill.addColorStop(0.58, '#845036')
  bodyFill.addColorStop(0.82, '#9a5f3c')
  bodyFill.addColorStop(1, '#5c3320')
  context.fillStyle = bodyFill
  context.fill(body)
  context.strokeStyle = 'rgba(24, 14, 10, 0.7)'
  context.lineWidth = 0.021
  context.stroke(body)

  context.save()
  context.clip(body)
  // 下方的暗影与右侧的月光，让壶腹鼓起来
  const shade = context.createRadialGradient(
    -0.05,
    0.42,
    0.05,
    -0.05,
    0.42,
    0.56,
  )
  shade.addColorStop(0, 'rgba(17, 9, 6, 0.42)')
  shade.addColorStop(1, 'rgba(17, 9, 6, 0)')
  context.fillStyle = shade
  context.fillRect(-0.6, 0.08, 1.2, 0.55)
  context.strokeStyle = 'rgba(242, 201, 144, 0.34)'
  context.lineWidth = 0.021
  context.beginPath()
  context.moveTo(0.31, -0.13)
  context.bezierCurveTo(0.445, 0.0, 0.405, 0.27, 0.26, 0.38)
  context.stroke()
  context.strokeStyle = 'rgba(246, 211, 160, 0.18)'
  context.lineWidth = 0.012
  context.beginPath()
  context.moveTo(0.36, -0.03)
  context.bezierCurveTo(0.43, 0.1, 0.39, 0.24, 0.3, 0.31)
  context.stroke()

  // 紫砂的细砂点
  for (let index = 0; index < 110; index += 1) {
    const px = (seeded(index + 11, 7) - 0.5) * 1.08
    const py = (seeded(index + 17, 13) - 0.5) * 0.64 + 0.07
    const hot = index % 3 === 0
    context.fillStyle = hot
      ? 'rgba(236, 189, 132, 0.16)'
      : 'rgba(22, 11, 8, 0.22)'
    context.beginPath()
    context.arc(
      px,
      py,
      0.005 + seeded(index + 31, 3) * 0.008,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()

  // 壶盖
  context.fillStyle = '#4a2a1c'
  context.beginPath()
  context.ellipse(0, -0.2, 0.25, 0.078, 0, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(230, 185, 128, 0.36)'
  context.lineWidth = 0.012
  context.stroke()
  const lid = context.createLinearGradient(-0.24, -0.28, 0.24, -0.18)
  lid.addColorStop(0, '#6d3d28')
  lid.addColorStop(0.55, '#9a5e3b')
  lid.addColorStop(1, '#6d3d28')
  context.fillStyle = lid
  context.beginPath()
  context.moveTo(-0.235, -0.21)
  context.bezierCurveTo(-0.18, -0.285, 0.17, -0.29, 0.235, -0.21)
  context.bezierCurveTo(0.12, -0.155, -0.12, -0.155, -0.235, -0.21)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(30, 17, 12, 0.56)'
  context.lineWidth = 0.016
  context.stroke()

  // 盖钮
  context.fillStyle = '#4d2c1d'
  context.beginPath()
  context.ellipse(0, -0.31, 0.047, 0.036, 0, 0, TAU)
  context.fill()
  context.fillStyle = 'rgba(225, 171, 108, 0.46)'
  context.beginPath()
  context.ellipse(-0.012, -0.322, 0.02, 0.012, -0.2, 0, TAU)
  context.fill()

  // 壶盖下沿与壶肩的一线亮
  context.strokeStyle = 'rgba(239, 197, 137, 0.26)'
  context.lineWidth = 0.016
  context.beginPath()
  context.moveTo(-0.25, -0.135)
  context.bezierCurveTo(-0.16, -0.15, 0.16, -0.15, 0.255, -0.135)
  context.stroke()

  context.restore()
}

/* --------------------------------------------------------------------------
   框：人心所画的小框，与以天下为界的大框
   -------------------------------------------------------------------------- */

function drawSmallFrameLight(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  half: number,
  elapsed: number,
) {
  const { centerX: cx, centerY: cy } = layout
  const radius = Math.max(8, half * 0.085)
  context.save()
  context.beginPath()
  context.roundRect(cx - half, cy - half, half * 2, half * 2, radius)
  context.clip()
  const glow = context.createRadialGradient(
    cx - half * 0.16,
    cy - half * 0.12,
    half * 0.08,
    cx,
    cy,
    half * 1.34,
  )
  const breathe = 0.9 + 0.1 * Math.sin(elapsed * 0.0008)
  glow.addColorStop(0, `rgba(173, 117, 73, ${(0.1 * breathe).toFixed(3)})`)
  glow.addColorStop(0.55, 'rgba(173, 117, 73, 0.04)')
  glow.addColorStop(1, 'rgba(173, 117, 73, 0)')
  context.fillStyle = glow
  context.fillRect(cx - half, cy - half, half * 2, half * 2)
  context.restore()
}

function drawSmallFrameLine(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  half: number,
  elapsed: number,
) {
  const { centerX: cx, centerY: cy } = layout
  const radius = Math.max(8, half * 0.085)
  context.save()
  context.lineCap = 'round'
  context.setLineDash([Math.max(5, half * 0.052), Math.max(4.5, half * 0.036)])
  context.lineDashOffset = -elapsed * 0.003
  context.lineWidth = Math.max(1.2, half * 0.012)
  context.strokeStyle = 'rgba(171, 75, 55, 0.86)'
  context.shadowColor = 'rgba(171, 75, 55, 0.24)'
  context.shadowBlur = Math.max(8, half * 0.09)
  context.beginPath()
  context.roundRect(cx - half, cy - half, half * 2, half * 2, radius)
  context.stroke()
  context.restore()
}

function drawSeal(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  character: string,
  alpha: number,
) {
  if (alpha < 0.002) return
  context.save()
  context.globalAlpha *= alpha
  const radius = Math.max(2, size * 0.14)
  context.fillStyle = '#a94834'
  context.beginPath()
  context.roundRect(x - size / 2, y - size / 2, size, size, radius)
  context.fill()
  context.strokeStyle = 'rgba(251, 226, 184, 0.55)'
  context.lineWidth = Math.max(1, size * 0.03)
  context.beginPath()
  context.roundRect(
    x - size / 2 + size * 0.075,
    y - size / 2 + size * 0.075,
    size * 0.85,
    size * 0.85,
    radius * 0.65,
  )
  context.stroke()
  context.fillStyle = '#f7e5c4'
  context.font = `600 ${size * 0.62}px ${SERIF}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(character, x, y + size * 0.025)
  context.restore()
}

function drawFrameSeals(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  half: number,
  inside: boolean,
) {
  const { centerX: cx, centerY: cy } = layout
  const size = clamp(half * 0.23, 22, 36)
  const topY = cy - half + size * 0.8
  drawSeal(
    context,
    cx - half + size * 0.8,
    topY,
    size,
    '得',
    inside ? 1 : 0.27,
  )
  drawSeal(
    context,
    cx + half + size * 0.78,
    topY,
    size,
    '失',
    inside ? 0.27 : 1,
  )
}

function drawHeartMark(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  half: number,
  elapsed: number,
) {
  const size = clamp(half * 0.22, 20, 30)
  const pulse = 1 + 0.035 * Math.sin(elapsed * 0.0024)
  const x = layout.centerX - half - size * 0.66
  const y = layout.centerY - half - size * 0.28
  context.save()
  context.translate(x, y)
  context.scale(pulse, pulse)
  context.fillStyle = 'rgba(249, 241, 224, 0.88)'
  context.beginPath()
  context.arc(0, 0, size * 0.52, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(164, 69, 49, 0.92)'
  context.lineWidth = Math.max(1.2, size * 0.055)
  context.stroke()
  context.fillStyle = '#a94834'
  context.font = `600 ${size * 0.58}px ${SERIF}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('心', 0, size * 0.03)
  context.restore()
}

function drawOuterFrame(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  reveal: number,
) {
  const { width: w, height: h } = layout
  const inset = clamp(Math.min(w, h) * 0.018, 8, 16)
  const radius = Math.max(7, inset * 0.72)
  const lineAlpha = 0.07 + reveal * 0.33
  context.save()
  context.strokeStyle = `rgba(73, 67, 50, ${lineAlpha.toFixed(3)})`
  context.lineWidth = 1
  context.beginPath()
  context.roundRect(inset, inset, w - inset * 2, h - inset * 2, radius)
  context.stroke()

  // 四角比边线略亮一点
  context.strokeStyle = `rgba(132, 69, 49, ${(0.09 + reveal * 0.34).toFixed(3)})`
  context.lineWidth = 1.4
  const corner = Math.min(24, inset * 2.6)
  for (const [x, y, dx, dy] of [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ] as const) {
    context.beginPath()
    context.moveTo(x + dx * corner, y)
    context.lineTo(x + dx * radius, y)
    context.quadraticCurveTo(x, y, x, y + dy * radius)
    context.lineTo(x, y + dy * corner)
    context.stroke()
  }

  if (reveal > 0.01) {
    const size = clamp(w * 0.009, 10.5, 13)
    context.globalAlpha = smoothstep(0.2, 0.95, reveal) * 0.9
    context.fillStyle = 'rgba(81, 72, 54, 0.8)'
    context.font = `500 ${size}px ${SERIF}`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    const y = inset + size * 2
    const x = w - inset - size * 2.3
    context.fillText('天', x, y)
    context.fillText('下', x + size * 1.45, y)
  }
  context.restore()
}

export function drawWudeScene(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)
  drawNightSky(context, layout, elapsed)
  drawMoon(context, layout, elapsed)
  drawStillLake(context, layout, elapsed)

  const t2 = elapsed - PHASE_STARTS[2]
  const reveal = elapsed < PHASE_STARTS[2] ? 0 : smoothstep(0, 5200, t2)
  const zoom = lerp(1, REVEALED_ZOOM, reveal)
  const half = layout.radius * zoom
  const offset = potOffsetAt(elapsed, layout.wide)
  const inside = Math.abs(offset) < 1
  const x = layout.centerX + half * offset
  const y = layout.centerY
  const size = half * 0.93

  drawSmallFrameLight(context, layout, half, elapsed)

  const potTilt =
    Math.sin(elapsed * 0.00062) * 0.012 + offset * 0.022
  drawPotRipples(context, x, y, size, elapsed, 0.9)
  drawPot(context, x, y, size, elapsed, potTilt)

  drawSmallFrameLine(context, layout, half, elapsed)
  drawFrameSeals(context, layout, half, inside)
  drawHeartMark(context, layout, half, elapsed)
  drawOuterFrame(context, layout, reveal)
}
