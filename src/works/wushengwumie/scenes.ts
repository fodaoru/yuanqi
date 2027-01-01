export interface WushengLayout {
  width: number
  height: number
  dpr: number
  wide: boolean
  cx: number
  groundY: number
  scale: number
}

/** 树→材→桌→柴→饭→人→土→树；最后一项是这一段因缘链走完之后的新树。 */
export const PHASE_STARTS = [
  0, 12000, 26000, 37000, 49000, 61000, 69000, 81000,
] as const

export const FINAL_AT = PHASE_STARTS[7]


export function phaseAt(elapsed: number) {
  if (elapsed >= FINAL_AT) return 7
  for (let index = 6; index >= 0; index -= 1) {
    if (elapsed >= PHASE_STARTS[index]) return index
  }
  return 0
}

function phaseProgress(elapsed: number, phase: number) {
  if (phase >= 7) return 1
  return clamp(
    (elapsed - PHASE_STARTS[phase]) /
      (PHASE_STARTS[phase + 1] - PHASE_STARTS[phase]),
    0,
    1,
  )
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'

type Rgb = readonly [number, number, number]

export const STATE_NAMES = ['树', '材', '桌', '柴', '饭', '人', '土', '树'] as const
export const STATE_CONTOURS = [
  { x: 0, y: -0.86, rx: 0.65, ry: 0.92 },
  { x: 0, y: -0.28, rx: 0.8, ry: 0.37 },
  { x: 0, y: -0.31, rx: 0.97, ry: 0.42 },
  { x: 0, y: -0.27, rx: 0.58, ry: 0.36 },
  { x: 0, y: -0.33, rx: 0.5, ry: 0.4 },
  { x: 0, y: -0.65, rx: 0.6, ry: 0.7 },
  { x: 0, y: -0.15, rx: 0.84, ry: 0.33 },
  { x: 0, y: -0.63, rx: 0.48, ry: 0.72 },
] as const
const STATE_ANCHORS = [
  { x: 0.82, y: -1.13 },
  { x: 0.75, y: -0.65 },
  { x: 0.98, y: -0.79 },
  { x: 0.62, y: -0.67 },
  { x: 0.62, y: -0.77 },
  { x: 0.64, y: -1.05 },
  { x: 0.82, y: -0.45 },
  { x: 0.55, y: -1.0 },
] as const

const BG_TOP: Rgb[] = [
  [247, 241, 225],
  [246, 237, 217],
  [246, 234, 213],
  [247, 230, 206],
  [249, 236, 211],
  [247, 234, 214],
  [243, 235, 213],
  [247, 243, 224],
]
const BG_BOTTOM: Rgb[] = [
  [224, 228, 201],
  [229, 220, 193],
  [234, 216, 186],
  [234, 202, 161],
  [240, 216, 174],
  [229, 213, 184],
  [211, 209, 174],
  [219, 227, 197],
]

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

function rgba(color: Rgb, alpha = 1) {
  return `rgba(${Math.round(color[0])}, ${Math.round(color[1])}, ${Math.round(color[2])}, ${alpha})`
}

function mixColor(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
  ]
}

function shade(color: Rgb, amount: number): Rgb {
  const target: Rgb = amount < 0 ? [24, 25, 22] : [255, 250, 235]
  return mixColor(color, target, Math.abs(amount))
}

export function computeWushengLayout(
  width: number,
  height: number,
  dpr: number,
): WushengLayout {
  const wide = width >= 900
  const scale = wide
    ? Math.min(width * 0.4, height * 0.33)
    : Math.min(width * 0.38, height * 0.3)
  const contentWidth = Math.min(width, 1280)
  const contentLeft = (width - contentWidth) / 2
  return {
    width,
    height,
    dpr,
    wide,
    cx: wide ? contentLeft + contentWidth * 0.61 : width / 2,
    groundY: height * 0.53 + scale * 0.57,
    scale,
  }
}

/* --------------------------------------------------------------------------
   暖纸、远山、地面
   -------------------------------------------------------------------------- */

function drawBackdrop(
  context: CanvasRenderingContext2D,
  layout: WushengLayout,
  elapsed: number,
  top: Rgb,
  bottom: Rgb,
) {
  const { width, height, cx, groundY, scale } = layout
  const paper = context.createLinearGradient(0, 0, 0, height)
  paper.addColorStop(0, rgba(top))
  paper.addColorStop(0.62, rgba(mixColor(top, bottom, 0.45)))
  paper.addColorStop(1, rgba(bottom))
  context.fillStyle = paper
  context.fillRect(0, 0, width, height)

  // 一团很淡的暖光，像旧纸上的日色
  const bloom = context.createRadialGradient(
    cx + scale * 0.12,
    groundY - scale * 1.05,
    0,
    cx + scale * 0.12,
    groundY - scale * 1.05,
    scale * 2.1,
  )
  bloom.addColorStop(0, 'rgba(255, 248, 223, 0.5)')
  bloom.addColorStop(0.42, 'rgba(255, 245, 214, 0.18)')
  bloom.addColorStop(1, 'rgba(255, 245, 214, 0)')
  context.fillStyle = bloom
  context.fillRect(0, 0, width, height)

  // 远山：只是两条几乎看不清的淡墨
  context.save()
  for (let layer = 0; layer < 2; layer += 1) {
    context.beginPath()
    context.moveTo(-20, groundY)
    const base = groundY - scale * (0.13 + layer * 0.07)
    for (let x = -20; x <= width + 20; x += 24) {
      const phase = x * 0.008 + layer * 1.6
      const y =
        base -
        Math.sin(phase) * scale * 0.035 -
        Math.sin(phase * 0.41 + 0.7) * scale * 0.035
      context.lineTo(x, y)
    }
    context.lineTo(width + 20, groundY)
    context.closePath()
    context.fillStyle = rgba(
      shade(bottom, -0.18),
      layer === 0 ? 0.16 : 0.1,
    )
    context.fill()
  }
  context.restore()

  // 纸纤维与细小的旧痕
  context.save()
  for (let index = 0; index < 130; index += 1) {
    const x = seeded(index + 11, 7) * width
    const y = seeded(index + 17, 13) * height
    const len = 3 + seeded(index + 3, 19) * 14
    const angle = (seeded(index + 29, 23) - 0.5) * 0.6
    context.strokeStyle = `rgba(111, 91, 59, ${(
      0.035 +
      seeded(index + 37, 31) * 0.075
    ).toFixed(3)})`
    context.lineWidth = 0.7 + seeded(index + 41, 43) * 0.7
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
    context.stroke()
  }
  context.restore()

  // 光里慢慢浮动的尘埃
  context.save()
  for (let index = 0; index < 16; index += 1) {
    const speed = 0.004 + seeded(index + 7, 5) * 0.006
    const x =
      ((seeded(index + 51, 3) * width + elapsed * speed + width) % width)
    const y =
      groundY -
      scale * (0.3 + seeded(index + 59, 9) * 1.25) +
      Math.sin(elapsed * 0.0006 + index) * 5
    const radius = 0.8 + seeded(index + 63, 15) * 1.8
    const alpha =
      0.12 +
      seeded(index + 67, 29) * 0.15 +
      Math.sin(elapsed * 0.0009 + index * 1.7) * 0.04
    context.fillStyle = `rgba(255, 248, 226, ${Math.max(0, alpha).toFixed(3)})`
    context.beginPath()
    context.arc(x, y, radius, 0, TAU)
    context.fill()
  }
  context.restore()
}

function drawGrass(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number,
  seed: number,
) {
  context.save()
  context.strokeStyle = 'rgba(86, 91, 58, 0.55)'
  context.lineCap = 'round'
  for (let index = 0; index < 4; index += 1) {
    const sway =
      Math.sin(elapsed * 0.0008 + seed + index * 1.7) * size * 0.18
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

function drawGround(
  context: CanvasRenderingContext2D,
  layout: WushengLayout,
  elapsed: number,
) {
  const { width, cx, groundY, scale } = layout
  context.save()
  context.translate(cx, groundY + 4)
  context.scale(1, 0.18)
  const shadow = context.createRadialGradient(0, 0, 0, 0, 0, scale * 1.03)
  shadow.addColorStop(0, 'rgba(73, 53, 32, 0.26)')
  shadow.addColorStop(0.65, 'rgba(73, 53, 32, 0.1)')
  shadow.addColorStop(1, 'rgba(73, 53, 32, 0)')
  context.fillStyle = shadow
  context.beginPath()
  context.arc(0, 0, scale * 1.03, 0, TAU)
  context.fill()
  context.restore()

  context.save()
  for (let line = 0; line < 2; line += 1) {
    context.beginPath()
    for (let x = -10; x <= width + 10; x += 18) {
      const y =
        groundY +
        line * 3 +
        Math.sin(x * 0.007 + 0.7) * 1.2 +
        Math.sin(x * 0.017 + line) * 0.7
      if (x === -10) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.strokeStyle =
      line === 0 ? 'rgba(88, 70, 44, 0.32)' : 'rgba(88, 70, 44, 0.13)'
    context.lineWidth = line === 0 ? 1.15 : 0.8
    context.stroke()
  }
  context.restore()

  // 地边的几丛草
  const grassSize = scale * 0.09
  drawGrass(context, cx - scale * 1.08, groundY, grassSize, elapsed, 3)
  drawGrass(context, cx - scale * 0.97, groundY + 2, grassSize * 0.7, elapsed, 8)
  drawGrass(context, cx + scale * 0.98, groundY + 1, grassSize * 0.8, elapsed, 5)
  drawGrass(context, cx + scale * 1.09, groundY + 2, grassSize, elapsed, 12)
}

/* --------------------------------------------------------------------------
   树、木材、桌
   -------------------------------------------------------------------------- */

export function drawMatureTree(
  context: CanvasRenderingContext2D,
  elapsed: number,
  wind = 0,
) {
  context.save()
  context.rotate(Math.sin(elapsed * 0.0008) * 0.006 + wind)

  // 树干：底下粗、往上分叉
  const bark = context.createLinearGradient(-0.2, 0, 0.1, 0)
  bark.addColorStop(0, '#6b5034')
  bark.addColorStop(0.45, '#8a6c49')
  bark.addColorStop(1, '#5d432b')
  context.fillStyle = bark
  context.beginPath()
  context.moveTo(-0.18, 0)
  context.bezierCurveTo(-0.145, -0.2, -0.13, -0.4, -0.145, -0.57)
  context.bezierCurveTo(-0.16, -0.72, -0.22, -0.82, -0.3, -0.92)
  context.lineTo(-0.21, -0.98)
  context.bezierCurveTo(-0.14, -0.86, -0.08, -0.77, -0.065, -0.66)
  context.bezierCurveTo(-0.01, -0.77, 0.035, -0.86, 0.09, -0.96)
  context.lineTo(0.18, -0.91)
  context.bezierCurveTo(0.1, -0.8, 0.05, -0.7, 0.04, -0.55)
  context.bezierCurveTo(0.06, -0.36, 0.08, -0.17, 0.08, 0)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(69, 47, 27, 0.35)'
  context.lineWidth = 0.009
  context.stroke()

  context.strokeStyle = '#654a31'
  context.lineCap = 'round'
  context.lineWidth = 0.055
  context.beginPath()
  context.moveTo(-0.06, -0.58)
  context.quadraticCurveTo(-0.3, -0.73, -0.45, -0.86)
  context.stroke()
  context.beginPath()
  context.moveTo(0.045, -0.61)
  context.quadraticCurveTo(0.25, -0.76, 0.4, -0.9)
  context.stroke()
  context.lineWidth = 0.035
  context.beginPath()
  context.moveTo(-0.075, -0.77)
  context.quadraticCurveTo(-0.18, -0.94, -0.19, -1.08)
  context.stroke()
  context.beginPath()
  context.moveTo(0.06, -0.79)
  context.quadraticCurveTo(0.12, -0.96, 0.08, -1.12)
  context.stroke()

  // 树皮上的纵纹
  context.save()
  context.strokeStyle = 'rgba(48, 34, 20, 0.32)'
  context.lineWidth = 0.012
  for (let index = 0; index < 4; index += 1) {
    context.beginPath()
    context.moveTo(-0.11 + index * 0.045, -0.05)
    context.bezierCurveTo(
      -0.08 + index * 0.045,
      -0.19,
      -0.09 + index * 0.045,
      -0.35,
      -0.07 + index * 0.045,
      -0.48,
    )
    context.stroke()
  }
  context.restore()

  // 树冠：几团叠起来的水彩色
  const blobs: { x: number; y: number; rx: number; ry: number; color: string }[] = [
    { x: -0.46, y: -1.15, rx: 0.27, ry: 0.23, color: '#798e62' },
    { x: 0.43, y: -1.2, rx: 0.3, ry: 0.24, color: '#778b5c' },
    { x: -0.08, y: -1.43, rx: 0.43, ry: 0.29, color: '#82986a' },
    { x: -0.23, y: -1.15, rx: 0.36, ry: 0.25, color: '#6f8559' },
    { x: 0.19, y: -1.28, rx: 0.34, ry: 0.27, color: '#8ca172' },
    { x: 0.0, y: -1.05, rx: 0.32, ry: 0.17, color: '#6b8057' },
  ]
  for (let index = 0; index < blobs.length; index += 1) {
    const blob = blobs[index]
    context.save()
    context.globalAlpha *= 0.88
    const wash = context.createRadialGradient(
      blob.x - blob.rx * 0.3,
      blob.y - blob.ry * 0.4,
      0,
      blob.x,
      blob.y,
      blob.rx * 1.3,
    )
    wash.addColorStop(0, '#a1b47e')
    wash.addColorStop(0.55, blob.color)
    wash.addColorStop(1, '#5e7450')
    context.fillStyle = wash
    context.beginPath()
    context.ellipse(blob.x, blob.y, blob.rx, blob.ry, 0, 0, TAU)
    context.fill()
    context.restore()
  }

  // 叶片：让树冠不是一团平的色块
  context.save()
  for (let index = 0; index < 28; index += 1) {
    const bx = -0.52 + seeded(index + 3, 5) * 1.04
    const by = -1.55 + seeded(index + 9, 11) * 0.5
    const leafAngle = seeded(index + 13, 19) * TAU
    const leafLength = 0.035 + seeded(index + 17, 23) * 0.055
    context.fillStyle =
      index % 3 === 0
        ? 'rgba(179, 197, 143, 0.55)'
        : index % 3 === 1
          ? 'rgba(88, 114, 73, 0.45)'
          : 'rgba(196, 204, 152, 0.38)'
    context.beginPath()
    context.ellipse(
      bx,
      by,
      leafLength,
      leafLength * 0.4,
      leafAngle,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()

  // 树根旁的小草
  context.save()
  context.strokeStyle = 'rgba(79, 86, 54, 0.55)'
  context.lineCap = 'round'
  context.lineWidth = 0.018
  for (let index = 0; index < 5; index += 1) {
    const side = index < 2 ? -1 : 1
    const x = side * (0.2 + index * 0.035)
    context.beginPath()
    context.moveTo(x, 0)
    context.quadraticCurveTo(
      x + side * 0.03,
      -0.08,
      x + side * 0.055,
      -0.16 - index * 0.015,
    )
    context.stroke()
  }
  context.restore()

  context.restore()
}

export function drawLog(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  halfHeight: number,
  seed: number,
  tilt = 0,
) {
  context.save()
  context.translate(x, y)
  context.rotate(tilt)
  const left = -length / 2
  const right = length / 2
  const top = -halfHeight
  const bottom = halfHeight

  const bark = context.createLinearGradient(0, top, 0, bottom)
  bark.addColorStop(0, '#bd9360')
  bark.addColorStop(0.32, '#9d7449')
  bark.addColorStop(0.75, '#7a5635')
  bark.addColorStop(1, '#5f432b')
  context.fillStyle = bark
  context.beginPath()
  context.moveTo(left + 0.05, top)
  context.lineTo(right - 0.06, top + 0.006)
  context.quadraticCurveTo(right - 0.005, top + 0.025, right, 0)
  context.quadraticCurveTo(right - 0.005, bottom - 0.02, right - 0.06, bottom)
  context.lineTo(left + 0.06, bottom - 0.004)
  context.quadraticCurveTo(left + 0.015, bottom - 0.025, left, 0)
  context.quadraticCurveTo(left + 0.02, top + 0.025, left + 0.05, top)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(62, 42, 25, 0.42)'
  context.lineWidth = 0.011
  context.stroke()

  // 木纹
  context.save()
  context.strokeStyle = 'rgba(72, 48, 26, 0.32)'
  context.lineWidth = 0.011
  for (let index = 0; index < 3; index += 1) {
    const yy = -halfHeight * 0.45 + index * halfHeight * 0.42
    context.beginPath()
    context.moveTo(left + 0.13, yy)
    context.bezierCurveTo(
      left + length * 0.35,
      yy - 0.01,
      left + length * 0.65,
      yy + 0.018,
      right - 0.15,
      yy + 0.006,
    )
    context.stroke()
  }
  context.restore()

  // 断面年轮
  const endX = right - 0.015
  context.fillStyle = '#e1c28f'
  context.beginPath()
  context.ellipse(endX, 0, 0.061, halfHeight * 0.9, 0.02, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(92, 64, 34, 0.55)'
  context.lineWidth = 0.011
  context.stroke()
  for (let ring = 1; ring <= 3; ring += 1) {
    context.strokeStyle = `rgba(119, 80, 39, ${0.36 - ring * 0.07})`
    context.lineWidth = 0.009
    context.beginPath()
    context.ellipse(
      endX,
      0,
      0.061 * (ring / 4),
      halfHeight * 0.9 * (ring / 4),
      0.02,
      0,
      TAU,
    )
    context.stroke()
  }
  context.beginPath()
  context.ellipse(endX, 0, 0.008, 0.012, 0, 0, TAU)
  context.fillStyle = 'rgba(119, 78, 37, 0.55)'
  context.fill()

  // 树皮上的小裂口
  context.strokeStyle = 'rgba(59, 39, 22, 0.3)'
  context.lineWidth = 0.012
  context.beginPath()
  context.moveTo(left + 0.2 + seeded(seed, 7) * 0.18, top + 0.025)
  context.lineTo(left + 0.24 + seeded(seed, 7) * 0.18, top + 0.055)
  context.stroke()
  context.restore()
}

export function drawTimberChips(context: CanvasRenderingContext2D) {
  context.save()
  for (let index = 0; index < 9; index += 1) {
    context.strokeStyle = 'rgba(183, 145, 89, 0.55)'
    context.lineWidth = 0.013
    context.beginPath()
    const x = 0.45 + index * 0.055
    const y = -0.035 + (index % 3) * 0.014
    context.moveTo(x, y)
    context.quadraticCurveTo(x + 0.035, y - 0.03, x + 0.06, y + 0.015)
    context.stroke()
  }
  context.restore()
}

export function drawTimber(context: CanvasRenderingContext2D) {
  drawLog(context, -0.31, -0.18, 0.77, 0.19, 1, -0.012)
  drawLog(context, 0.28, -0.17, 0.76, 0.18, 2, 0.015)
  drawLog(context, -0.035, -0.45, 0.8, 0.185, 3, 0.008)
  drawTimberChips(context)
}

export function drawTable(
  context: CanvasRenderingContext2D,
  legGrow = 1,
) {
  const frontTop = -0.36
  const backTop = -0.6
  const legBottomFront = lerp(frontTop, 0, legGrow)
  const legBottomBack = lerp(backTop, 0, legGrow)

  // 后腿
  context.save()
  context.fillStyle = '#785536'
  for (const x of [-0.55, 0.55]) {
    context.beginPath()
    context.moveTo(x - 0.043, backTop)
    context.lineTo(x + 0.043, backTop)
    context.lineTo(x + 0.032, legBottomBack)
    context.lineTo(x - 0.034, legBottomBack)
    context.closePath()
    context.fill()
  }
  context.restore()

  // 前腿
  context.save()
  const legGrad = context.createLinearGradient(-0.8, 0, 0.8, 0)
  legGrad.addColorStop(0, '#6e4b30')
  legGrad.addColorStop(0.5, '#906a45')
  legGrad.addColorStop(1, '#66442b')
  context.fillStyle = legGrad
  for (const x of [-0.76, 0.76]) {
    context.beginPath()
    context.moveTo(x - 0.052, frontTop)
    context.lineTo(x + 0.052, frontTop)
    context.lineTo(x + 0.036, legBottomFront)
    context.lineTo(x - 0.04, legBottomFront)
    context.closePath()
    context.fill()
  }
  context.restore()

  // 桌沿
  context.save()
  const apron = context.createLinearGradient(0, -0.37, 0, -0.27)
  apron.addColorStop(0, '#8e6642')
  apron.addColorStop(1, '#6b492f')
  context.fillStyle = apron
  context.beginPath()
  context.moveTo(-0.8, -0.36)
  context.lineTo(0.8, -0.36)
  context.lineTo(0.79, -0.285)
  context.lineTo(-0.79, -0.285)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(67, 42, 24, 0.45)'
  context.lineWidth = 0.01
  context.stroke()
  context.restore()

  // 桌面
  const top = new Path2D()
  top.moveTo(-0.72, backTop)
  top.lineTo(0.72, backTop)
  top.lineTo(0.92, frontTop)
  top.lineTo(-0.92, frontTop)
  top.closePath()
  const surface = context.createLinearGradient(-0.7, backTop, 0.4, frontTop)
  surface.addColorStop(0, '#d8b381')
  surface.addColorStop(0.45, '#c79b68')
  surface.addColorStop(1, '#ad7d4d')
  context.fillStyle = surface
  context.fill(top)
  context.strokeStyle = 'rgba(86, 57, 31, 0.6)'
  context.lineWidth = 0.011
  context.stroke(top)

  // 桌面木纹
  context.save()
  context.clip(top)
  for (let index = 0; index < 7; index += 1) {
    const y = -0.585 + index * 0.032
    context.strokeStyle = `rgba(101, 67, 33, ${0.26 - index * 0.013})`
    context.lineWidth = 0.011
    context.beginPath()
    context.moveTo(-0.9, y + 0.024)
    context.bezierCurveTo(
      -0.45,
      y - 0.025 + (index % 2) * 0.008,
      0.16,
      y + 0.018,
      0.92,
      y + 0.05,
    )
    context.stroke()
  }
  // 树结
  for (const [kx, ky] of [
    [0.27, -0.48],
    [-0.33, -0.44],
  ]) {
    context.strokeStyle = 'rgba(97, 62, 29, 0.35)'
    context.lineWidth = 0.012
    context.beginPath()
    context.ellipse(kx, ky, 0.055, 0.025, -0.12, 0, TAU)
    context.stroke()
    context.beginPath()
    context.ellipse(kx, ky, 0.03, 0.013, -0.12, 0, TAU)
    context.stroke()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   柴、灶火、饭与锅
   -------------------------------------------------------------------------- */

function drawSplitPiece(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  tilt: number,
  seed: number,
) {
  context.save()
  context.translate(x, y)
  context.rotate(tilt)
  const left = -width / 2
  const right = width / 2
  const top = -height / 2
  const bottom = height / 2
  const face = context.createLinearGradient(0, top, 0, bottom)
  face.addColorStop(0, '#d1aa76')
  face.addColorStop(0.55, '#b78a58')
  face.addColorStop(1, '#8d663f')
  context.fillStyle = face
  context.beginPath()
  context.moveTo(left, top)
  context.lineTo(right - 0.015, top + 0.012)
  context.lineTo(right + 0.012, bottom - 0.022)
  context.lineTo(right - 0.03, bottom)
  context.lineTo(left + 0.02, bottom - 0.006)
  context.quadraticCurveTo(left - 0.008, 0.02, left, top)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(69, 43, 23, 0.55)'
  context.lineWidth = 0.011
  context.stroke()

  // 树皮留在下沿
  context.strokeStyle = 'rgba(67, 43, 25, 0.55)'
  context.lineWidth = 0.035
  context.beginPath()
  context.moveTo(left + 0.015, bottom - 0.02)
  context.quadraticCurveTo(0, bottom + 0.008, right - 0.035, bottom - 0.018)
  context.stroke()

  // 木纹与裂纹
  context.strokeStyle = 'rgba(91, 59, 30, 0.36)'
  context.lineWidth = 0.011
  for (let index = 0; index < 2; index += 1) {
    context.beginPath()
    context.moveTo(left + 0.06, top + height * (0.32 + index * 0.3))
    context.quadraticCurveTo(
      left + width * 0.45,
      top + height * (0.22 + index * 0.3),
      right - 0.05,
      top + height * (0.36 + index * 0.26),
    )
    context.stroke()
  }
  const crackX = left + width * (0.45 + seeded(seed, 3) * 0.15)
  context.beginPath()
  context.moveTo(crackX, top)
  context.lineTo(crackX + 0.013, top + height * 0.34)
  context.lineTo(crackX - 0.004, top + height * 0.44)
  context.strokeStyle = 'rgba(67, 42, 21, 0.45)'
  context.stroke()
  context.restore()
}

export function drawFirewood(context: CanvasRenderingContext2D) {
  drawSplitPiece(context, -0.34, -0.16, 0.34, 0.185, -0.04, 1)
  drawSplitPiece(context, 0.0, -0.15, 0.34, 0.195, 0.015, 2)
  drawSplitPiece(context, 0.34, -0.16, 0.33, 0.18, 0.025, 3)
  drawSplitPiece(context, -0.2, -0.35, 0.33, 0.19, 0.06, 4)
  drawSplitPiece(context, 0.19, -0.35, 0.33, 0.19, -0.055, 5)
  drawSplitPiece(context, 0.0, -0.54, 0.36, 0.19, 0.025, 6)

  // 草绳，把一捆柴扎住
  context.save()
  context.strokeStyle = 'rgba(189, 159, 103, 0.92)'
  context.lineWidth = 0.033
  context.lineCap = 'round'
  for (const x of [-0.16, 0.18]) {
    context.beginPath()
    context.moveTo(x, -0.63)
    context.quadraticCurveTo(x + 0.018, -0.4, x - 0.008, -0.02)
    context.stroke()
  }
  context.strokeStyle = 'rgba(116, 88, 48, 0.45)'
  context.lineWidth = 0.01
  for (const x of [-0.16, 0.18]) {
    for (let index = 0; index < 5; index += 1) {
      context.beginPath()
      context.moveTo(x - 0.015, -0.54 + index * 0.11)
      context.lineTo(x + 0.016, -0.5 + index * 0.11)
      context.stroke()
    }
  }
  context.restore()
}

function drawSteam(
  context: CanvasRenderingContext2D,
  elapsed: number,
  x: number,
  y: number,
  height: number,
  alpha: number,
  seed: number,
) {
  if (alpha <= 0.002) return
  context.save()
  context.globalAlpha *= alpha
  context.lineCap = 'round'
  for (let index = 0; index < 3; index += 1) {
    const offset = (index - 1) * 0.14
    const top = y - height * (0.8 + index * 0.12)
    const sway = Math.sin(elapsed * 0.001 + index * 1.6 + seed) * 0.055
    const curl = new Path2D()
    curl.moveTo(x + offset, y)
    curl.bezierCurveTo(
      x + offset - 0.06,
      y - height * 0.3,
      x + offset + 0.1 + sway,
      y - height * 0.58,
      x + offset - 0.015 - sway,
      top,
    )
    context.strokeStyle = 'rgba(116, 107, 83, 0.2)'
    context.lineWidth = 0.044 - index * 0.005
    context.stroke(curl)
    context.strokeStyle = `rgba(255, 248, 232, ${0.5 - index * 0.07})`
    context.lineWidth = 0.027 - index * 0.003
    context.stroke(curl)
  }
  context.restore()
}

export function drawRiceBowl(
  context: CanvasRenderingContext2D,
  elapsed: number,
  rice = 1,
  steam = 1,
) {
  context.save()

  // 圈足
  context.fillStyle = '#d7bc91'
  context.beginPath()
  context.ellipse(0, -0.012, 0.18, 0.04, 0, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(100, 72, 40, 0.46)'
  context.lineWidth = 0.01
  context.stroke()

  // 碗身
  const bowlGrad = context.createLinearGradient(-0.36, -0.44, 0.38, 0.03)
  bowlGrad.addColorStop(0, '#fbf7ec')
  bowlGrad.addColorStop(0.45, '#efe6d0')
  bowlGrad.addColorStop(0.8, '#dac8a9')
  bowlGrad.addColorStop(1, '#bca886')
  context.fillStyle = bowlGrad
  context.beginPath()
  context.moveTo(-0.42, -0.42)
  context.bezierCurveTo(-0.42, -0.25, -0.31, -0.075, -0.13, -0.032)
  context.lineTo(-0.1, -0.01)
  context.lineTo(0.1, -0.01)
  context.lineTo(0.13, -0.032)
  context.bezierCurveTo(0.31, -0.075, 0.42, -0.25, 0.42, -0.42)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(96, 77, 52, 0.45)'
  context.lineWidth = 0.011
  context.stroke()

  // 碗口
  context.beginPath()
  context.ellipse(0, -0.42, 0.42, 0.078, 0, 0, TAU)
  context.fillStyle = '#f5eedf'
  context.fill()
  context.strokeStyle = 'rgba(107, 130, 128, 0.55)'
  context.lineWidth = 0.013
  context.stroke()
  context.beginPath()
  context.ellipse(0, -0.422, 0.365, 0.055, 0, 0, TAU)
  context.fillStyle = rice > 0.02 ? 'rgba(42, 41, 34, 0.12)' : '#d5c5a5'
  context.fill()

  // 碗身的一线淡青
  context.strokeStyle = 'rgba(114, 141, 138, 0.35)'
  context.lineWidth = 0.014
  context.beginPath()
  context.ellipse(0, -0.33, 0.35, 0.07, 0, 0.15, Math.PI - 0.15)
  context.stroke()

  // 饭
  if (rice > 0.015) {
    context.save()
    context.globalAlpha *= clamp(rice, 0, 1)
    context.translate(0, -0.42)
    context.scale(1, 0.22 + rice * 0.78)
    context.translate(0, 0.42)
    const mound = context.createLinearGradient(0, -0.63, 0, -0.4)
    mound.addColorStop(0, '#fffaf0')
    mound.addColorStop(0.7, '#f5ecd7')
    mound.addColorStop(1, '#e9dcc0')
    context.fillStyle = mound
    context.beginPath()
    context.moveTo(-0.33, -0.42)
    context.bezierCurveTo(-0.28, -0.54, -0.14, -0.62, 0, -0.635)
    context.bezierCurveTo(0.14, -0.62, 0.28, -0.54, 0.33, -0.42)
    context.quadraticCurveTo(0, -0.36, -0.33, -0.42)
    context.closePath()
    context.fill()
    context.strokeStyle = 'rgba(150, 131, 96, 0.24)'
    context.lineWidth = 0.009
    context.stroke()
    for (let index = 0; index < 22; index += 1) {
      const gx = -0.25 + seeded(index + 4, 5) * 0.5
      const gy = -0.58 + seeded(index + 8, 11) * 0.13
      context.fillStyle =
        index % 3 === 0
          ? 'rgba(255, 255, 247, 0.9)'
          : 'rgba(192, 175, 139, 0.42)'
      context.beginPath()
      context.ellipse(gx, gy, 0.016, 0.009, (index % 4) * 0.6, 0, TAU)
      context.fill()
    }
    context.restore()
  }

  drawSteam(context, elapsed, 0, -0.64, 0.52, steam, 4)
  context.restore()
}

export function drawStovePot(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  context.save()

  // 锅
  const iron = context.createLinearGradient(-0.35, -0.82, 0.36, -0.35)
  iron.addColorStop(0, '#5e5c52')
  iron.addColorStop(0.45, '#393a35')
  iron.addColorStop(1, '#232724')
  context.fillStyle = iron
  context.beginPath()
  context.moveTo(-0.35, -0.82)
  context.bezierCurveTo(-0.37, -0.6, -0.25, -0.38, 0, -0.36)
  context.bezierCurveTo(0.25, -0.38, 0.37, -0.6, 0.35, -0.82)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(22, 22, 18, 0.7)'
  context.lineWidth = 0.012
  context.stroke()

  // 锅沿、锅盖
  context.beginPath()
  context.ellipse(0, -0.82, 0.37, 0.075, 0, 0, TAU)
  context.fillStyle = '#5a554a'
  context.fill()
  context.strokeStyle = 'rgba(30, 29, 23, 0.55)'
  context.stroke()
  context.beginPath()
  context.ellipse(0, -0.88, 0.32, 0.062, 0, 0, TAU)
  const lid = context.createLinearGradient(0, -0.95, 0, -0.83)
  lid.addColorStop(0, '#716a5a')
  lid.addColorStop(1, '#3d3d36')
  context.fillStyle = lid
  context.fill()
  context.strokeStyle = 'rgba(26, 25, 20, 0.5)'
  context.stroke()
  context.beginPath()
  context.arc(0, -0.945, 0.035, 0, TAU)
  context.fillStyle = '#504c42'
  context.fill()

  // 锅耳
  context.strokeStyle = '#3d3c35'
  context.lineWidth = 0.038
  context.lineCap = 'round'
  for (const side of [-1, 1]) {
    context.beginPath()
    context.arc(side * 0.35, -0.68, 0.065, Math.PI * 0.55, Math.PI * 1.45, side < 0)
    context.stroke()
  }

  // 土灶
  const clay = context.createLinearGradient(0, -0.37, 0, 0.02)
  clay.addColorStop(0, '#bd966d')
  clay.addColorStop(1, '#8e6a48')
  context.fillStyle = clay
  context.beginPath()
  context.moveTo(-0.56, 0.02)
  context.lineTo(-0.52, -0.17)
  context.quadraticCurveTo(-0.51, -0.34, -0.31, -0.37)
  context.lineTo(0.31, -0.37)
  context.quadraticCurveTo(0.51, -0.34, 0.52, -0.17)
  context.lineTo(0.56, 0.02)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(72, 49, 28, 0.45)'
  context.lineWidth = 0.011
  context.stroke()

  // 灶膛
  context.fillStyle = '#31271d'
  context.beginPath()
  context.moveTo(-0.24, 0.015)
  context.lineTo(-0.24, -0.14)
  context.quadraticCurveTo(-0.21, -0.26, 0, -0.27)
  context.quadraticCurveTo(0.21, -0.26, 0.24, -0.14)
  context.lineTo(0.24, 0.015)
  context.closePath()
  context.fill()

  // 灶身上的几道抹痕
  context.strokeStyle = 'rgba(83, 57, 33, 0.24)'
  context.lineWidth = 0.01
  for (let index = 0; index < 3; index += 1) {
    context.beginPath()
    context.moveTo(-0.46 + index * 0.04, -0.26 + index * 0.04)
    context.quadraticCurveTo(-0.2, -0.33 + index * 0.04, 0.05, -0.28 + index * 0.04)
    context.stroke()
  }

  drawSteam(context, elapsed, 0, -0.95, 0.42, 0.75, 9)
  context.restore()
}

export function drawFire(
  context: CanvasRenderingContext2D,
  elapsed: number,
  amount: number,
) {
  if (amount <= 0.002) return
  context.save()
  context.globalAlpha *= amount
  const glow = context.createRadialGradient(0, -0.16, 0, 0, -0.16, 0.56)
  glow.addColorStop(0, 'rgba(255, 196, 99, 0.5)')
  glow.addColorStop(0.35, 'rgba(236, 131, 52, 0.22)')
  glow.addColorStop(1, 'rgba(236, 131, 52, 0)')
  context.fillStyle = glow
  context.beginPath()
  context.arc(0, -0.16, 0.56, 0, TAU)
  context.fill()

  const tongues = [
    { x: -0.13, h: 0.27, w: 0.11, color: '#d77936' },
    { x: 0.06, h: 0.42, w: 0.15, color: '#e59042' },
    { x: 0.2, h: 0.22, w: 0.09, color: '#d97f39' },
    { x: 0.0, h: 0.3, w: 0.095, color: '#f4c467' },
  ]
  for (let index = 0; index < tongues.length; index += 1) {
    const tongue = tongues[index]
    const flicker =
      1 + Math.sin(elapsed * 0.007 + index * 1.3) * 0.1 +
      Math.sin(elapsed * 0.013 + index) * 0.05
    const h = tongue.h * flicker
    const x = tongue.x
    context.fillStyle = tongue.color
    context.beginPath()
    context.moveTo(x - tongue.w, 0.02)
    context.bezierCurveTo(x - tongue.w * 0.8, -h * 0.35, x - 0.015, -h * 0.5, x + 0.04, -h)
    context.bezierCurveTo(x + 0.03, -h * 0.55, x + tongue.w, -h * 0.3, x + tongue.w, 0.02)
    context.closePath()
    context.fill()
  }
  context.restore()
}

export function drawAxe(
  context: CanvasRenderingContext2D,
  angle: number,
) {
  context.save()
  context.translate(-0.86, -0.72)
  context.rotate(angle)
  context.strokeStyle = '#64492f'
  context.lineWidth = 0.045
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(0.02, 0.1)
  context.lineTo(0.24, 0.58)
  context.stroke()
  context.fillStyle = '#50524d'
  context.beginPath()
  context.moveTo(-0.08, -0.04)
  context.quadraticCurveTo(0.05, -0.12, 0.16, 0.01)
  context.quadraticCurveTo(0.04, 0.17, -0.09, 0.12)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(35, 37, 35, 0.5)'
  context.lineWidth = 0.01
  context.stroke()
  context.restore()
}

/* --------------------------------------------------------------------------
   人、土、新树
   -------------------------------------------------------------------------- */

export function drawPersonFigure(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  context.save()
  context.rotate(Math.sin(elapsed * 0.0006) * 0.004)

  // 袍子
  const robe = context.createLinearGradient(-0.3, -0.86, 0.25, 0.05)
  robe.addColorStop(0, '#9d866e')
  robe.addColorStop(0.55, '#82705e')
  robe.addColorStop(1, '#695848')
  context.fillStyle = robe
  context.beginPath()
  context.moveTo(-0.29, -0.82)
  context.bezierCurveTo(-0.4, -0.63, -0.44, -0.34, -0.47, -0.12)
  context.bezierCurveTo(-0.48, 0.03, -0.28, 0.05, -0.16, 0.05)
  context.lineTo(0.16, 0.05)
  context.bezierCurveTo(0.28, 0.05, 0.48, 0.03, 0.47, -0.12)
  context.bezierCurveTo(0.44, -0.34, 0.4, -0.63, 0.29, -0.82)
  context.quadraticCurveTo(0, -0.9, -0.29, -0.82)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(64, 50, 36, 0.45)'
  context.lineWidth = 0.011
  context.stroke()

  // 盘坐的腿
  context.fillStyle = '#756452'
  context.beginPath()
  context.ellipse(-0.24, -0.015, 0.265, 0.145, -0.08, 0, TAU)
  context.fill()
  context.beginPath()
  context.ellipse(0.24, -0.015, 0.265, 0.145, 0.08, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(57, 44, 32, 0.38)'
  context.lineWidth = 0.011
  context.beginPath()
  context.moveTo(-0.3, -0.03)
  context.quadraticCurveTo(0, 0.01, 0.3, -0.03)
  context.stroke()

  // 衣褶
  context.strokeStyle = 'rgba(57, 45, 32, 0.24)'
  context.lineWidth = 0.01
  context.beginPath()
  context.moveTo(-0.17, -0.63)
  context.quadraticCurveTo(-0.22, -0.27, -0.13, -0.09)
  context.stroke()
  context.beginPath()
  context.moveTo(0.16, -0.66)
  context.quadraticCurveTo(0.19, -0.31, 0.13, -0.1)
  context.stroke()

  // 袖子
  context.strokeStyle = '#766451'
  context.lineCap = 'round'
  context.lineWidth = 0.14
  context.beginPath()
  context.moveTo(-0.3, -0.76)
  context.quadraticCurveTo(-0.45, -0.51, -0.39, -0.34)
  context.stroke()
  context.beginPath()
  context.moveTo(0.3, -0.76)
  context.quadraticCurveTo(0.45, -0.51, 0.39, -0.34)
  context.stroke()

  // 手
  context.fillStyle = '#d7aa82'
  context.beginPath()
  context.ellipse(-0.42, -0.32, 0.046, 0.035, -0.5, 0, TAU)
  context.fill()
  context.beginPath()
  context.ellipse(0.42, -0.32, 0.046, 0.035, 0.5, 0, TAU)
  context.fill()

  // 脖子
  context.fillStyle = '#d1a27a'
  context.beginPath()
  context.moveTo(-0.06, -0.82)
  context.lineTo(0.06, -0.82)
  context.lineTo(0.055, -0.91)
  context.lineTo(-0.055, -0.91)
  context.closePath()
  context.fill()

  // 脸
  const face = context.createRadialGradient(-0.045, -1.08, 0.01, 0, -1.03, 0.19)
  face.addColorStop(0, '#e8c49c')
  face.addColorStop(0.7, '#d9ad83')
  face.addColorStop(1, '#c7976e')
  context.fillStyle = face
  context.beginPath()
  context.ellipse(0, -1.03, 0.16, 0.175, 0, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(92, 62, 37, 0.42)'
  context.lineWidth = 0.01
  context.stroke()

  // 耳朵
  context.fillStyle = '#d3a47a'
  context.beginPath()
  context.ellipse(-0.166, -1.02, 0.025, 0.045, 0, 0, TAU)
  context.fill()
  context.beginPath()
  context.ellipse(0.166, -1.02, 0.025, 0.045, 0, 0, TAU)
  context.fill()

  // 白发
  const hair = '#d4ccbb'
  context.fillStyle = hair
  context.beginPath()
  context.moveTo(-0.165, -1.07)
  context.bezierCurveTo(-0.15, -1.22, -0.07, -1.245, 0, -1.245)
  context.bezierCurveTo(0.07, -1.245, 0.15, -1.22, 0.165, -1.07)
  context.quadraticCurveTo(0.07, -1.17, -0.01, -1.17)
  context.quadraticCurveTo(-0.09, -1.17, -0.165, -1.07)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(102, 91, 74, 0.5)'
  context.lineWidth = 0.01
  context.stroke()
  context.beginPath()
  context.ellipse(0, -1.27, 0.075, 0.065, 0, 0, TAU)
  context.fill()
  context.stroke()

  // 眉眼、鼻子与嘴
  context.strokeStyle = 'rgba(80, 56, 36, 0.7)'
  context.lineWidth = 0.011
  context.lineCap = 'round'
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * 0.09, -1.085)
    context.quadraticCurveTo(side * 0.063, -1.1, side * 0.034, -1.085)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 0.1, -1.094)
    context.quadraticCurveTo(side * 0.065, -1.11, side * 0.032, -1.098)
    context.stroke()
  }
  context.beginPath()
  context.moveTo(0, -1.05)
  context.lineTo(-0.004, -1.02)
  context.quadraticCurveTo(0.018, -1.012, 0.025, -1.018)
  context.stroke()
  context.beginPath()
  context.moveTo(-0.04, -0.972)
  context.quadraticCurveTo(0, -0.953, 0.043, -0.973)
  context.stroke()

  // 白须
  context.fillStyle = 'rgba(238, 232, 215, 0.95)'
  context.beginPath()
  context.moveTo(-0.045, -0.955)
  context.quadraticCurveTo(-0.015, -0.925, 0, -0.88)
  context.quadraticCurveTo(0.02, -0.93, 0.048, -0.952)
  context.quadraticCurveTo(0, -0.972, -0.045, -0.955)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(126, 112, 91, 0.35)'
  context.lineWidth = 0.008
  context.stroke()

  // 额上的纹
  context.strokeStyle = 'rgba(112, 78, 47, 0.25)'
  context.lineWidth = 0.008
  context.beginPath()
  context.moveTo(-0.045, -1.155)
  context.quadraticCurveTo(0, -1.165, 0.045, -1.155)
  context.stroke()

  context.restore()
}

export function drawPersonWithBowl(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  drawPersonFigure(context, elapsed)
  drawRiceBowl(context, elapsed, 0, 0)
}

export function drawEarthMound(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  context.save()
  const earth = context.createLinearGradient(0, -0.34, 0, 0.03)
  earth.addColorStop(0, '#9a7b56')
  earth.addColorStop(0.45, '#816344')
  earth.addColorStop(1, '#62482f')
  context.fillStyle = earth
  context.beginPath()
  context.moveTo(-0.78, 0.015)
  context.bezierCurveTo(-0.66, -0.17, -0.38, -0.31, 0, -0.34)
  context.bezierCurveTo(0.38, -0.31, 0.66, -0.17, 0.78, 0.015)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(61, 43, 25, 0.42)'
  context.lineWidth = 0.011
  context.stroke()

  // 土粒与小石
  for (let index = 0; index < 30; index += 1) {
    const x = (seeded(index + 4, 5) - 0.5) * 1.28
    const y = -0.06 - seeded(index + 7, 11) * 0.22
    const radius = 0.008 + seeded(index + 9, 17) * 0.016
    context.fillStyle =
      index % 3 === 0
        ? 'rgba(199, 171, 130, 0.45)'
        : 'rgba(70, 49, 28, 0.32)'
    context.beginPath()
    context.ellipse(x, y, radius * 1.6, radius, seeded(index, 3) * TAU, 0, TAU)
    context.fill()
  }

  // 几根细细的草
  context.strokeStyle = 'rgba(106, 113, 73, 0.64)'
  context.lineCap = 'round'
  for (let tuft = 0; tuft < 5; tuft += 1) {
    const x = -0.44 + tuft * 0.22
    for (let blade = 0; blade < 3; blade += 1) {
      const height = 0.1 + seeded(tuft * 3 + blade + 2, 9) * 0.095
      const sway =
        Math.sin(elapsed * 0.001 + tuft * 1.4 + blade) * 0.022 +
        (blade - 1) * 0.022
      context.lineWidth = 0.006 + seeded(tuft + blade + 4, 6) * 0.004
      context.beginPath()
      context.moveTo(x + (blade - 1) * 0.025, -0.1)
      context.quadraticCurveTo(
        x + (blade - 1) * 0.035,
        -0.18,
        x + sway,
        -0.19 - height,
      )
      context.stroke()
    }
  }

  // 一片落下的赭叶
  context.fillStyle = 'rgba(157, 104, 58, 0.75)'
  context.beginPath()
  context.ellipse(0.45, -0.23, 0.075, 0.027, 0.6, 0, TAU)
  context.fill()
  context.restore()
}

function drawYoungTree(
  context: CanvasRenderingContext2D,
  elapsed: number,
  growth: number,
) {
  if (growth <= 0.001) return
  context.save()
  context.translate(0, -0.235)
  context.scale(growth, growth)
  context.rotate(Math.sin(elapsed * 0.0008) * 0.008)

  // 细干
  context.strokeStyle = '#6e5333'
  context.lineCap = 'round'
  context.lineWidth = 0.05
  context.beginPath()
  context.moveTo(0, 0)
  context.quadraticCurveTo(-0.045, -0.42, 0.005, -0.88)
  context.stroke()
  context.lineWidth = 0.033
  context.beginPath()
  context.moveTo(-0.018, -0.53)
  context.quadraticCurveTo(-0.16, -0.65, -0.27, -0.77)
  context.stroke()
  context.beginPath()
  context.moveTo(-0.006, -0.66)
  context.quadraticCurveTo(0.13, -0.74, 0.24, -0.88)
  context.stroke()

  // 新叶
  const fresh: { x: number; y: number; rx: number; ry: number; color: string }[] = [
    { x: -0.225, y: -0.79, rx: 0.17, ry: 0.12, color: '#91a875' },
    { x: 0.21, y: -0.89, rx: 0.18, ry: 0.13, color: '#88a06f' },
    { x: 0.005, y: -1.01, rx: 0.2, ry: 0.15, color: '#99b17e' },
    { x: -0.115, y: -0.63, rx: 0.13, ry: 0.085, color: '#8ca372' },
    { x: 0.12, y: -0.6, rx: 0.12, ry: 0.075, color: '#9bb185' },
  ]
  const leafBaseAlpha = context.globalAlpha
  for (const leaf of fresh) {
    const light = context.createRadialGradient(
      leaf.x - leaf.rx * 0.3,
      leaf.y - leaf.ry * 0.4,
      0,
      leaf.x,
      leaf.y,
      leaf.rx * 1.3,
    )
    light.addColorStop(0, '#c3d29d')
    light.addColorStop(0.5, leaf.color)
    light.addColorStop(1, '#71865b')
    context.save()
    context.globalAlpha = leafBaseAlpha * 0.9
    context.fillStyle = light
    context.beginPath()
    context.ellipse(leaf.x, leaf.y, leaf.rx, leaf.ry, 0, 0, TAU)
    context.fill()
    context.restore()
  }

  // 叶脉
  context.strokeStyle = 'rgba(69, 93, 54, 0.35)'
  context.lineWidth = 0.012
  for (const leaf of fresh) {
    context.beginPath()
    context.moveTo(leaf.x - leaf.rx * 0.55, leaf.y + leaf.ry * 0.15)
    context.quadraticCurveTo(leaf.x, leaf.y - leaf.ry * 0.2, leaf.x + leaf.rx * 0.55, leaf.y - leaf.ry * 0.05)
    context.stroke()
  }

  context.restore()
}

/* --------------------------------------------------------------------------
   名相：朱砂相线 + 名印
   -------------------------------------------------------------------------- */

export function drawContour(
  context: CanvasRenderingContext2D,
  contour: { x: number; y: number; rx: number; ry: number },
  progress: number,
  alpha: number,
  seed: number,
) {
  if (progress <= 0.004 || alpha <= 0.004) return
  const sweep = TAU * clamp(progress, 0, 1)
  const start = -Math.PI / 2 + seed * 0.07
  const steps = Math.max(12, Math.ceil(90 * progress))
  context.save()
  context.globalAlpha *= alpha
  context.strokeStyle = 'rgba(177, 62, 43, 0.84)'
  context.lineWidth = 0.0085
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  for (let index = 0; index <= steps; index += 1) {
    const angle = start + (sweep * index) / steps
    const wobble =
      1 +
      Math.sin(angle * 3 + seed * 2.3) * 0.022 +
      Math.sin(angle * 7 + seed * 0.9) * 0.01
    const x = contour.x + Math.cos(angle) * contour.rx * wobble
    const y = contour.y + Math.sin(angle) * contour.ry * wobble
    if (index === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.stroke()
  context.fillStyle = 'rgba(177, 62, 43, 0.9)'
  context.beginPath()
  context.arc(
    contour.x + Math.cos(start) * contour.rx,
    contour.y + Math.sin(start) * contour.ry,
    0.013,
    0,
    TAU,
  )
  context.fill()
  context.restore()
}

export function drawSeal(
  context: CanvasRenderingContext2D,
  character: string,
  x: number,
  y: number,
  size: number,
  alpha: number,
  rotation: number,
) {
  if (alpha <= 0.004) return
  context.save()
  context.globalAlpha *= alpha
  context.translate(x, y)
  context.rotate(rotation)
  const half = size / 2
  context.fillStyle = 'rgba(173, 62, 45, 0.92)'
  context.beginPath()
  context.roundRect(-half, -half, size, size, size * 0.11)
  context.fill()
  context.strokeStyle = 'rgba(115, 38, 26, 0.64)'
  context.lineWidth = 0.01
  context.stroke()
  context.strokeStyle = 'rgba(248, 235, 208, 0.36)'
  context.lineWidth = 0.006
  context.beginPath()
  context.roundRect(-half + 0.024, -half + 0.024, size - 0.048, size - 0.048, size * 0.06)
  context.stroke()
  context.fillStyle = '#f8eedb'
  context.font = `600 ${size * 0.56}px ${SERIF}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(character, 0, size * 0.025)

  // 极小的钤印缺口，别让它像一枚电子图标
  context.fillStyle = 'rgba(249, 238, 214, 0.35)'
  for (let index = 0; index < 3; index += 1) {
    context.beginPath()
    context.arc(
      -half + (0.25 + seeded(index + 2, 3) * 0.7) * size,
      half - (0.12 + seeded(index + 4, 5) * 0.7) * size,
      0.008,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()
}

function drawNameLayer(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  const phase = phaseAt(elapsed)
  context.save()

  if (phase >= 7) {
    drawContour(context, STATE_CONTOURS[7], 1, 1, 7)
    drawSeal(
      context,
      STATE_NAMES[7],
      STATE_ANCHORS[7].x,
      STATE_ANCHORS[7].y,
      0.16,
      1,
      -0.025,
    )
    context.restore()
    return
  }

  const p = phaseProgress(elapsed, phase)
  const oldState = phase
  const newState = phase + 1
  // 旧相在走近中间态时退去；中间态停住时，画面上没有相线，也没有名印。
  const oldContour = 1 - smoothstep(0.12, 0.3, p)
  const newContour = smoothstep(0.64, 0.94, p)

  drawContour(context, STATE_CONTOURS[oldState], 1, oldContour, oldState + 1)
  drawContour(context, STATE_CONTOURS[newState], newContour, 1, newState + 1)

  const oldSeal = 1 - smoothstep(0.14, 0.3, p)
  const newSeal = smoothstep(0.68, 0.92, p)
  drawSeal(
    context,
    STATE_NAMES[oldState],
    STATE_ANCHORS[oldState].x,
    STATE_ANCHORS[oldState].y,
    0.16,
    oldSeal,
    -0.03 + oldState * 0.01,
  )
  drawSeal(
    context,
    STATE_NAMES[newState],
    STATE_ANCHORS[newState].x,
    STATE_ANCHORS[newState].y,
    0.16,
    newSeal,
    -0.02 - newState * 0.008,
  )
  context.restore()
}

/* --------------------------------------------------------------------------
   七段交接
   -------------------------------------------------------------------------- */

export function drawFloatingLeaves(
  context: CanvasRenderingContext2D,
  p: number,
  seed: number,
  count: number,
  startY: number,
  spread: number,
) {
  const local = clamp((p - 0.18) / 0.75, 0, 1)
  if (local <= 0) return
  context.save()
  context.globalAlpha *= 1 - smoothstep(0.87, 1, p)
  for (let index = 0; index < count; index += 1) {
    const fall = clamp(local * 1.25 - index * 0.055, 0, 1)
    if (fall <= 0) continue
    const startX = -spread / 2 + seeded(index + seed, 3) * spread
    const x =
      startX +
      Math.sin(fall * 4.2 + index * 1.7) * 0.16 +
      fall * 0.16 * (seeded(index + seed + 5, 7) - 0.5)
    const y = startY + fall * (startY < -0.7 ? 1.05 : 0.38)
    const size = 0.028 + seeded(index + seed + 8, 11) * 0.023
    context.fillStyle =
      index % 3 === 0
        ? 'rgba(150, 170, 106, 0.5)'
        : index % 3 === 1
          ? 'rgba(158, 111, 62, 0.6)'
          : 'rgba(120, 139, 81, 0.42)'
    context.beginPath()
    context.ellipse(
      x,
      y,
      size,
      size * 0.4,
      fall * 4 + index,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()
}

export function drawSaw(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  swing: number,
) {
  context.save()
  context.translate(x, y)
  context.rotate(-0.11 + swing * 0.02)
  context.fillStyle = '#5b5d59'
  context.beginPath()
  context.moveTo(-0.22, -0.025)
  context.lineTo(0.31, -0.018)
  context.lineTo(0.33, 0.028)
  context.lineTo(-0.2, 0.03)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(35, 38, 35, 0.6)'
  context.lineWidth = 0.008
  context.stroke()
  context.save()
  context.strokeStyle = '#4d4f4c'
  context.lineWidth = 0.012
  for (let index = 0; index < 14; index += 1) {
    const tx = 0.27 - index * 0.032
    context.beginPath()
    context.moveTo(tx, 0.027)
    context.lineTo(tx - 0.011, 0.052)
    context.lineTo(tx - 0.02, 0.027)
    context.stroke()
  }
  context.restore()
  context.fillStyle = '#805936'
  context.beginPath()
  context.roundRect(-0.35, -0.062, 0.15, 0.124, 0.045)
  context.fill()
  context.strokeStyle = 'rgba(52, 33, 18, 0.55)'
  context.stroke()
  context.fillStyle = 'rgba(40, 29, 20, 0.7)'
  context.beginPath()
  context.arc(-0.277, 0, 0.034, 0, TAU)
  context.fill()
  context.restore()
}

export function drawPlane(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  swing: number,
) {
  context.save()
  context.translate(x, y)
  context.rotate(-0.035 + swing * 0.028)
  // 刨刃
  context.fillStyle = '#c7c3b3'
  context.beginPath()
  context.moveTo(-0.075, -0.005)
  context.lineTo(-0.045, -0.145)
  context.lineTo(0.015, -0.135)
  context.lineTo(-0.012, 0.0)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(83, 81, 68, 0.55)'
  context.lineWidth = 0.009
  context.stroke()

  // 刨身
  context.fillStyle = '#67513a'
  context.beginPath()
  context.roundRect(-0.19, -0.065, 0.37, 0.125, 0.035)
  context.fill()
  context.strokeStyle = 'rgba(47, 35, 22, 0.6)'
  context.lineWidth = 0.01
  context.stroke()
  // 后把手
  context.strokeStyle = '#493b2c'
  context.lineWidth = 0.04
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(-0.161, -0.052)
  context.quadraticCurveTo(-0.19, -0.15, -0.095, -0.16)
  context.quadraticCurveTo(-0.032, -0.145, -0.055, -0.034)
  context.stroke()

  // 前手钮
  context.fillStyle = '#59452f'
  context.beginPath()
  context.roundRect(0.075, -0.135, 0.07, 0.1, 0.025)
  context.fill()

  // 刨口
  context.strokeStyle = '#bcb9ad'
  context.lineWidth = 0.014
  context.beginPath()
  context.moveTo(-0.11, 0.064)
  context.lineTo(0.085, 0.05)
  context.stroke()
  context.restore()
}

export function drawWoodChips(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  p: number,
  seed: number,
  color: string,
) {
  const local = clamp((p - 0.16) / 0.72, 0, 1)
  if (local <= 0) return
  context.save()
  context.globalAlpha *= 1 - smoothstep(0.86, 0.99, p)
  context.strokeStyle = color
  context.lineWidth = 0.014
  context.lineCap = 'round'
  for (let index = 0; index < 16; index += 1) {
    const angle = seeded(index + seed, 3) * TAU
    const dist = (0.18 + seeded(index + seed + 9, 11) * 0.72) * local
    const dx = Math.cos(angle) * dist
    const dy = -Math.abs(Math.sin(angle)) * dist * 0.6 + 0.18 * local * local
    if (dy + y > 0.04) continue
    context.beginPath()
    context.moveTo(x + dx, y + dy)
    context.quadraticCurveTo(
      x + dx + 0.04,
      y + dy - 0.03,
      x + dx + 0.08,
      y + dy + 0.015,
    )
    context.stroke()
  }
  context.restore()
}

export const CUT_LOG_ROW = [
  { x: -0.72, y: -0.19, len: 0.64, h: 0.17, seed: 1, tilt: 0 },
  { x: 0, y: -0.19, len: 0.66, h: 0.18, seed: 2, tilt: 0 },
  { x: 0.72, y: -0.19, len: 0.64, h: 0.17, seed: 3, tilt: 0 },
] as const

export const TIMBER_LOG_TARGET = [
  { x: -0.31, y: -0.18, len: 0.77, h: 0.19, seed: 1, tilt: -0.012 },
  { x: 0.28, y: -0.17, len: 0.76, h: 0.18, seed: 2, tilt: 0.015 },
  { x: -0.035, y: -0.45, len: 0.8, h: 0.185, seed: 3, tilt: 0.008 },
] as const

function drawPhase0(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  // ① 树立着被锯：树身摇晃、锯子在缺口来回。② 树倒，树冠淡去。
  // ③ 倒下的一根长干被横锯成三截。④ 三截木料滚成一叠。
  const treeAlpha = 1 - smoothstep(0.4, 0.53, p)
  const treeLean = smoothstep(0.25, 0.43, p) * 0.42
  if (treeAlpha > 0.002) {
    context.save()
    context.globalAlpha *= treeAlpha
    context.rotate(treeLean)
    const shrink = 1 - smoothstep(0.22, 0.43, p) * 0.07
    context.scale(shrink, shrink)
    drawMatureTree(context, elapsed)
    context.restore()
  }

  drawFloatingLeaves(context, p, 3, 14, -1.43, 0.82)

  // 伐木锯
  const fellSawAlpha =
    smoothstep(0.02, 0.11, p) * (1 - smoothstep(0.37, 0.47, p))
  if (fellSawAlpha > 0.002) {
    context.save()
    context.globalAlpha *= fellSawAlpha
    drawSaw(
      context,
      0.08 + Math.sin(p * TAU * 4.2) * 0.07,
      -0.27,
      Math.sin(p * TAU * 4.2),
    )
    context.restore()
  }

  // 树倒以后，地上先是一整根长干
  const longAlpha =
    smoothstep(0.43, 0.55, p) * (1 - smoothstep(0.61, 0.7, p))
  if (longAlpha > 0.002) {
    context.save()
    context.globalAlpha *= longAlpha
    drawLog(context, 0.04, -0.215, 1.58, 0.215, 7, 0)
    const cutProgress = smoothstep(0.54, 0.66, p)
    context.strokeStyle = 'rgba(61, 42, 24, 0.68)'
    context.lineWidth = 0.02
    for (const cutX of [-0.27, 0.27]) {
      if (cutProgress <= 0) continue
      context.beginPath()
      context.moveTo(cutX, -0.42)
      context.lineTo(cutX, lerp(-0.42, 0.0, cutProgress))
      context.stroke()
    }
    context.restore()
  }

  // 横锯：把长干锯成一截一截的木材
  const cutSawAlpha =
    smoothstep(0.52, 0.59, p) * (1 - smoothstep(0.68, 0.77, p))
  if (cutSawAlpha > 0.002) {
    const cutProgress = smoothstep(0.54, 0.68, p)
    const cutX = cutProgress < 0.5 ? -0.27 : 0.27
    context.save()
    context.globalAlpha *= cutSawAlpha
    context.translate(cutX, -0.34)
    context.scale(0.56, 0.56)
    drawSaw(context, 0, 0, Math.sin(p * TAU * 8))
    context.restore()
  }

  // 一截一截的木材：先在原地排开，再叠成木料
  const piecesAlpha = smoothstep(0.61, 0.73, p)
  if (piecesAlpha > 0.002) {
    const stack = smoothstep(0.76, 0.94, p)
    context.save()
    context.globalAlpha *= piecesAlpha
    for (let index = 0; index < 3; index += 1) {
      const from = CUT_LOG_ROW[index]
      const to = TIMBER_LOG_TARGET[index]
      drawLog(
        context,
        lerp(from.x, to.x, stack),
        lerp(from.y, to.y, stack) - (1 - stack) * 0.012,
        lerp(from.len, to.len, stack),
        lerp(from.h, to.h, stack),
        from.seed,
        lerp(from.tilt, to.tilt, stack) + (1 - stack) * (index === 1 ? 0.028 : 0),
      )
    }
    context.restore()
    context.save()
    context.globalAlpha *= smoothstep(0.92, 1, p)
    drawTimberChips(context)
    context.restore()
  }

  // 锯末
  const dust = smoothstep(0.12, 0.28, p) * (1 - smoothstep(0.84, 0.98, p))
  if (dust > 0.002) {
    context.save()
    context.globalAlpha *= dust
    for (let index = 0; index < 22; index += 1) {
      const dx = 0.12 + seeded(index + 5, 3) * 0.48
      const dy = -0.27 + seeded(index + 9, 13) * 0.15 + (p - 0.24) * 0.2
      context.fillStyle = 'rgba(208, 173, 117, 0.75)'
      context.beginPath()
      context.ellipse(dx, dy, 0.012, 0.005, index * 0.9, 0, TAU)
      context.fill()
    }
    context.restore()
  }
}

export function drawWoodBoard(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  tilt: number,
) {
  context.save()
  context.translate(x, y)
  context.rotate(tilt)
  const wood = context.createLinearGradient(0, -height / 2, 0, height / 2)
  wood.addColorStop(0, '#d9b382')
  wood.addColorStop(0.5, '#c79c68')
  wood.addColorStop(1, '#a97b4c')
  context.fillStyle = wood
  context.beginPath()
  context.roundRect(-width / 2, -height / 2, width, height, 0.035)
  context.fill()
  context.strokeStyle = 'rgba(80, 54, 29, 0.55)'
  context.lineWidth = 0.011
  context.stroke()

  // 木纹
  context.save()
  context.beginPath()
  context.roundRect(-width / 2, -height / 2, width, height, 0.035)
  context.clip()
  for (let index = 0; index < 4; index += 1) {
    const yy = -height * 0.3 + index * height * 0.22
    context.strokeStyle = 'rgba(103, 69, 34, 0.33)'
    context.lineWidth = 0.01
    context.beginPath()
    context.moveTo(-width / 2, yy)
    context.bezierCurveTo(
      -width * 0.2,
      yy - height * 0.2,
      width * 0.22,
      yy + height * 0.18,
      width / 2,
      yy + height * 0.05,
    )
    context.stroke()
  }
  context.restore()

  // 板头两端的断面
  context.fillStyle = 'rgba(234, 211, 174, 0.8)'
  context.beginPath()
  context.ellipse(-width / 2 + 0.008, 0, 0.016, height * 0.43, 0, 0, TAU)
  context.fill()
  context.restore()
}

function drawPhase1(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  void elapsed
  const timberAlpha = 1 - smoothstep(0.12, 0.33, p)
  const partsIn = smoothstep(0.14, 0.32, p)
  const partsOut = 1 - smoothstep(0.63, 0.83, p)
  const partsAlpha = partsIn * partsOut
  const assembly = smoothstep(0.55, 0.82, p)

  if (timberAlpha > 0.002) {
    context.save()
    context.globalAlpha *= timberAlpha
    context.translate(0, 0.035 * smoothstep(0.1, 0.32, p))
    drawTimber(context)
    context.restore()
  }

  // 先把木料破成：一张桌面、四条桌腿。
  const boardAlpha = partsAlpha
  if (boardAlpha > 0.002) {
    context.save()
    context.globalAlpha *= boardAlpha
    const topY = lerp(-0.66, -0.58, assembly)
    drawWoodBoard(context, 0, topY, 1.38, 0.2, -0.008)

    const looseX = [-0.66, -0.23, 0.23, 0.66]
    const joinedX = [-0.76, -0.55, 0.55, 0.76]
    const legTilts = [-0.025, 0.018, -0.02, 0.022]
    for (let index = 0; index < 4; index += 1) {
      drawWoodBoard(
        context,
        lerp(looseX[index], joinedX[index], assembly),
        -0.2,
        0.115,
        0.42,
        lerp(legTilts[index], 0, assembly),
      )
    }
    context.restore()
  }

  // 破料的小锯
  const cutSawAlpha =
    smoothstep(0.02, 0.08, p) * (1 - smoothstep(0.16, 0.27, p))
  if (cutSawAlpha > 0.002) {
    context.save()
    context.globalAlpha *= cutSawAlpha
    context.translate(0.22, -0.32)
    context.scale(0.62, 0.62)
    drawSaw(context, 0, Math.sin(p * TAU * 4) * 0.025, Math.sin(p * TAU * 4))
    context.restore()
  }

  // 刨桌面
  const planeAlpha =
    smoothstep(0.25, 0.35, p) * (1 - smoothstep(0.52, 0.66, p))
  if (planeAlpha > 0.002) {
    const planeY = lerp(-0.79, -0.71, assembly)
    context.save()
    context.globalAlpha *= planeAlpha
    drawPlane(
      context,
      Math.sin(p * TAU * 3.4) * 0.18,
      planeY + Math.sin(p * TAU * 3.4) * 0.009,
      Math.sin(p * TAU * 3.4),
    )
    context.restore()
    const chipAlpha = planeAlpha
    context.save()
    context.globalAlpha *= chipAlpha
    for (let index = 0; index < 11; index += 1) {
      const curlX = -0.46 + seeded(index + 23, 7) * 0.92
      const curlY =
        -0.78 +
        seeded(index + 27, 11) * 0.14 +
        Math.sin(p * 5 + index) * 0.025
      context.strokeStyle = 'rgba(191, 150, 92, 0.62)'
      context.lineWidth = 0.014
      context.beginPath()
      context.moveTo(curlX, curlY)
      context.bezierCurveTo(
        curlX + 0.07,
        curlY - 0.045,
        curlX + 0.12,
        curlY + 0.03,
        curlX + 0.075,
        curlY + 0.055,
      )
      context.stroke()
    }
    context.restore()
  }

  // 桌面落下来，四条腿对上去，拼成一张桌。
  const tableAlpha = smoothstep(0.58, 0.86, p)
  if (tableAlpha > 0.002) {
    context.save()
    context.globalAlpha *= tableAlpha
    context.translate(0, 0.055 * (1 - tableAlpha))
    const scale = 0.965 + tableAlpha * 0.035
    context.scale(scale, scale)
    drawTable(context, smoothstep(0.55, 0.82, p))
    context.restore()
  }
}

export function drawTableCracks(
  context: CanvasRenderingContext2D,
  p: number,
) {
  const progress = smoothstep(0.05, 0.32, p)
  if (progress <= 0.002) return
  context.save()
  context.beginPath()
  context.moveTo(-0.72, -0.6)
  context.lineTo(0.72, -0.6)
  context.lineTo(0.92, -0.36)
  context.lineTo(-0.92, -0.36)
  context.closePath()
  context.clip()
  context.strokeStyle = 'rgba(64, 41, 23, 0.68)'
  context.lineWidth = 0.016
  context.lineJoin = 'round'

  const cracks = [
    [
      [-0.06, -0.6],
      [0.02, -0.52],
      [0.11, -0.5],
      [0.17, -0.42],
      [0.31, -0.36],
    ],
    [
      [0.18, -0.52],
      [0.26, -0.55],
      [0.32, -0.51],
    ],
  ] as const
  for (let c = 0; c < cracks.length; c += 1) {
    const points = cracks[c]
    context.beginPath()
    context.moveTo(points[0][0], points[0][1])
    const maxSegments = (points.length - 1) * progress
    for (let index = 1; index < points.length; index += 1) {
      const segment = clamp(maxSegments - (index - 1), 0, 1)
      const [x0, y0] = points[index - 1]
      const [x1, y1] = points[index]
      context.lineTo(lerp(x0, x1, segment), lerp(y0, y1, segment))
      if (segment < 1) break
    }
    context.stroke()
  }
  context.restore()
}

function drawPhase2(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  const tableAlpha = 1 - smoothstep(0.2, 0.52, p)
  const firewoodAlpha = smoothstep(0.35, 0.75, p)

  if (tableAlpha > 0.002) {
    context.save()
    context.globalAlpha *= tableAlpha
    context.rotate(-smoothstep(0.22, 0.5, p) * 0.018)
    context.translate(0, smoothstep(0.24, 0.5, p) * 0.035)
    drawTable(context)
    drawTableCracks(context, p)
    context.restore()
  }

  if (firewoodAlpha > 0.002) {
    context.save()
    context.globalAlpha *= firewoodAlpha
    context.translate(0, 0.06 * (1 - firewoodAlpha))
    drawFirewood(context)
    context.restore()
  }

  const axeAlpha =
    smoothstep(0.25, 0.36, p) * (1 - smoothstep(0.58, 0.7, p))
  if (axeAlpha > 0.002) {
    context.save()
    context.globalAlpha *= axeAlpha
    drawAxe(
      context,
      -0.9 + Math.sin(clamp((p - 0.26) / 0.28, 0, 1) * Math.PI) * 0.9,
    )
    context.restore()
  }

  drawWoodChips(context, -0.22, -0.44, p, 15, 'rgba(179, 137, 82, 0.62)')
  drawWoodChips(context, 0.28, -0.4, p, 19, 'rgba(199, 159, 102, 0.55)')
  void elapsed
}

function drawPhase3(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  const firewoodAlpha =
    1 - smoothstep(0.21, 0.5, p)
  const setupAlpha =
    smoothstep(0.07, 0.31, p) * (1 - smoothstep(0.77, 0.96, p))
  const fire = smoothstep(0.09, 0.32, p) * (1 - smoothstep(0.7, 0.94, p))
  const bowlAlpha = smoothstep(0.6, 0.9, p)

  if (setupAlpha > 0.002) {
    context.save()
    context.globalAlpha *= setupAlpha
    drawStovePot(context, elapsed)
    context.restore()
  }
  if (fire > 0.002) drawFire(context, elapsed, fire)
  if (firewoodAlpha > 0.002) {
    context.save()
    context.globalAlpha *= firewoodAlpha
    context.translate(0, 0.04 * (1 - firewoodAlpha))
    drawFirewood(context)
    context.restore()
  }
  if (bowlAlpha > 0.002) {
    context.save()
    context.globalAlpha *= bowlAlpha
    context.translate(0, 0.035 * (1 - bowlAlpha))
    drawRiceBowl(context, elapsed, 1, 1)
    context.restore()
  }
}

function drawPhase4(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  const personAlpha = smoothstep(0.11, 0.62, p)
  if (personAlpha > 0.002) {
    context.save()
    context.globalAlpha *= personAlpha
    context.translate(0, 0.075 * (1 - personAlpha))
    drawPersonFigure(context, elapsed)
    context.restore()
  }

  const rice = 1 - smoothstep(0.24, 0.7, p)
  const steam = 1 - smoothstep(0.08, 0.46, p)
  drawRiceBowl(context, elapsed, rice, steam)

  const stickAlpha =
    smoothstep(0.24, 0.36, p) * (1 - smoothstep(0.72, 0.84, p))
  if (stickAlpha > 0.002) {
    const lift = Math.sin(
      clamp((p - 0.27) / 0.43, 0, 1) * Math.PI,
    )
    const tipX = lerp(0.13, 0.01, lift)
    const tipY = lerp(-0.44, -0.94, lift)
    context.save()
    context.globalAlpha *= stickAlpha
    context.strokeStyle = '#493522'
    context.lineWidth = 0.019
    context.lineCap = 'round'
    for (let index = 0; index < 2; index += 1) {
      context.beginPath()
      context.moveTo(0.36 + index * 0.022, -0.3)
      context.lineTo(tipX + index * 0.03, tipY - index * 0.018)
      context.stroke()
    }
    if (lift > 0.18) {
      context.fillStyle = 'rgba(255, 249, 232, 0.96)'
      context.beginPath()
      context.ellipse(tipX + 0.015, tipY - 0.028, 0.06, 0.04, -0.2, 0, TAU)
      context.fill()
    }
    context.restore()
  }
}

function drawPhase5(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  // 先让土从身前长起来，盖住下半身；人与土同在一处停几秒，再慢慢隐去人形。
  const personAlpha = 1 - smoothstep(0.66, 0.94, p)
  const soilAlpha = smoothstep(0.28, 0.62, p)

  if (personAlpha > 0.002) {
    context.save()
    context.globalAlpha *= personAlpha
    const settle = smoothstep(0.22, 0.64, p)
    context.translate(0, 0.09 * settle)
    context.scale(1 - 0.025 * settle, 1 - 0.04 * settle)
    drawPersonWithBowl(context, elapsed)
    context.restore()
  }

  drawFloatingLeaves(context, p, 17, 10, -1.06, 0.72)

  if (soilAlpha > 0.002) {
    context.save()
    context.globalAlpha *= soilAlpha
    context.translate(0, 0.05 * (1 - soilAlpha))
    drawEarthMound(context, elapsed)
    context.restore()
  }
}

function drawPhase6(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  const growth = smoothstep(0.07, 0.93, p)
  drawEarthMound(context, elapsed)
  drawYoungTree(context, elapsed, growth)
}

function drawFinal(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  drawEarthMound(context, elapsed)
  drawYoungTree(context, elapsed, 1)
}

function drawPhase(
  context: CanvasRenderingContext2D,
  elapsed: number,
  phase: number,
  p: number,
) {
  switch (phase) {
    case 0:
      drawPhase0(context, elapsed, p)
      break
    case 1:
      drawPhase1(context, elapsed, p)
      break
    case 2:
      drawPhase2(context, elapsed, p)
      break
    case 3:
      drawPhase3(context, elapsed, p)
      break
    case 4:
      drawPhase4(context, elapsed, p)
      break
    case 5:
      drawPhase5(context, elapsed, p)
      break
    default:
      drawPhase6(context, elapsed, p)
  }
  void elapsed
}

export function drawWushengScene(
  context: CanvasRenderingContext2D,
  layout: WushengLayout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)

  const phase = phaseAt(elapsed)
  const p = phaseProgress(elapsed, phase)
  let top: Rgb = BG_TOP[7]
  let bottom: Rgb = BG_BOTTOM[7]
  if (phase < 7) {
    top = mixColor(BG_TOP[phase], BG_TOP[phase + 1], p)
    bottom = mixColor(BG_BOTTOM[phase], BG_BOTTOM[phase + 1], p)
  }

  drawBackdrop(context, layout, elapsed, top, bottom)
  drawGround(context, layout, elapsed)

  context.save()
  context.translate(layout.cx, layout.groundY)
  context.scale(layout.scale, layout.scale)
  if (phase >= 7) drawFinal(context, elapsed)
  else drawPhase(context, elapsed, phase, p)
  drawNameLayer(context, elapsed)
  context.restore()
}
