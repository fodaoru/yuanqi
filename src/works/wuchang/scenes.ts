/**
 * 无常观 · 第五图
 *
 * 一处河湾，日月轮转，山上起了屋，屋里添了人；
 * 一代人老去，屋梁塌回土里，新屋里又有了孩子。
 * 没有冰杯，只有山河、日月、草木和人家。
 */

export interface WuChangLayout {
  width: number
  height: number
  dpr: number
  wide: boolean
  viewX: number
  viewY: number
  viewW: number
  viewH: number
  scale: number
  offsetX: number
  offsetY: number
}

export const WUCHANG_PHASE_STARTS = [0, 6500, 18000, 31000, 44000, 56000, 67000] as const
export const WUCHANG_TOTAL_MS = 80000

export function phaseAtWuchang(elapsed: number) {
  if (elapsed < WUCHANG_PHASE_STARTS[1]) return 0
  if (elapsed < WUCHANG_PHASE_STARTS[2]) return 1
  if (elapsed < WUCHANG_PHASE_STARTS[3]) return 2
  if (elapsed < WUCHANG_PHASE_STARTS[4]) return 3
  if (elapsed < WUCHANG_PHASE_STARTS[5]) return 4
  if (elapsed < WUCHANG_PHASE_STARTS[6]) return 5
  return 6
}

const WORLD_W = 1000
const TAU = Math.PI * 2
const SKY_CYCLE = 15000
const SKY_OFFSET = 0.18

type Pt = readonly [number, number]
type Corner = [number, number]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  if (edge0 === edge1) return value < edge0 ? 0 : 1
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function seeded(index: number, seed: number) {
  const value = Math.sin(index * 127.1 + seed * 311.7 + 17.13) * 43758.5453
  return value - Math.floor(value)
}

export function computeWuChangLayout(
  width: number,
  height: number,
  dpr: number,
): WuChangLayout {
  const wide = width >= 701

  if (wide) {
    const contentWidth = Math.min(width, 1280)
    const contentLeft = (width - contentWidth) / 2
    const left = Math.max(contentLeft + contentWidth * 0.2, contentLeft + 250)
    const rightPad = Math.max(16, width * 0.025)
    const regionW = Math.max(300, width - left - rightPad)
    const regionH = Math.max(270, height * 0.74)
    const scale = Math.min(regionW / 760, regionH / 525)
    return {
      width,
      height,
      dpr,
      wide,
      viewX: 210,
      viewY: 60,
      viewW: 760,
      viewH: 525,
      scale,
      offsetX: left + (regionW - 760 * scale) / 2,
      offsetY: height * 0.135,
    }
  }

  const pad = Math.max(16, Math.min(24, width * 0.04))
  const viewX = 260
  const viewW = 620
  const scale = Math.min((width - pad * 2) / viewW, (height * 0.56) / 525)
  return {
    width,
    height,
    dpr,
    wide,
    viewX,
    viewY: 60,
    viewW,
    viewH: 525,
    scale,
    offsetX: pad + (width - pad * 2 - viewW * scale) / 2,
    offsetY: height * 0.205,
  }
}

/* --------------------------------------------------------------------------
   日月
   -------------------------------------------------------------------------- */

interface SkyState {
  night: number
  body: 'sun' | 'moon' | null
  x: number
  y: number
  arc: number
}

function getSky(elapsed: number): SkyState {
  const u = (elapsed / SKY_CYCLE + SKY_OFFSET) % 1
  if (u < 0.5) {
    const t = u * 2
    return {
      night: 0,
      body: 'sun',
      x: lerp(615, 810, t),
      y: 178 - Math.sin(Math.PI * t) * 72,
      arc: Math.sin(Math.PI * t),
    }
  }
  const t = (u - 0.5) * 2
  return {
    night: Math.sin(Math.PI * t),
    body: 'moon',
    x: lerp(810, 615, t),
    y: 176 - Math.sin(Math.PI * t) * 68,
    arc: Math.sin(Math.PI * t),
  }
}

function drawSun(context: CanvasRenderingContext2D, x: number, y: number, arc: number) {
  const radius = 19
  const halo = context.createRadialGradient(x, y, 4, x, y, 74)
  halo.addColorStop(0, `rgba(203, 125, 77, ${(0.19 * arc).toFixed(3)})`)
  halo.addColorStop(0.55, `rgba(203, 125, 77, ${(0.065 * arc).toFixed(3)})`)
  halo.addColorStop(1, 'rgba(203, 125, 77, 0)')
  context.fillStyle = halo
  context.beginPath()
  context.arc(x, y, 74, 0, TAU)
  context.fill()
  context.fillStyle = 'rgba(192, 111, 69, 0.86)'
  context.beginPath()
  context.arc(x, y, radius, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(143, 81, 50, 0.42)'
  context.lineWidth = 1.1
  context.stroke()
}

function drawMoon(context: CanvasRenderingContext2D, x: number, y: number, arc: number) {
  const radius = 17
  const halo = context.createRadialGradient(x, y, 4, x, y, 54)
  halo.addColorStop(0, `rgba(230, 223, 197, ${(0.21 * arc).toFixed(3)})`)
  halo.addColorStop(1, 'rgba(230, 223, 197, 0)')
  context.fillStyle = halo
  context.beginPath()
  context.arc(x, y, 54, 0, TAU)
  context.fill()
  context.fillStyle = `rgba(228, 218, 190, ${(0.9 * Math.max(0.45, arc)).toFixed(3)})`
  context.beginPath()
  context.arc(x, y, radius, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(139, 125, 96, 0.48)'
  context.lineWidth = 1.1
  context.stroke()
  context.fillStyle = `rgba(161, 145, 111, ${(0.38 * Math.max(0.45, arc)).toFixed(3)})`
  context.beginPath()
  context.arc(x - 5, y - 4, 3.4, 0, TAU)
  context.fill()
  context.beginPath()
  context.arc(x + 5, y + 4, 2.3, 0, TAU)
  context.fill()
  context.beginPath()
  context.arc(x + 2, y - 7, 1.4, 0, TAU)
  context.fill()
}

function drawSky(
  context: CanvasRenderingContext2D,
  elapsed: number,
  sky: SkyState,
) {
  if (sky.night > 0.002) {
    context.save()
    context.translate(520, 50)
    context.scale(1, 0.44)
    const wash = context.createRadialGradient(0, 0, 18, 0, 0, 520)
    wash.addColorStop(0, `rgba(76, 101, 110, ${(0.17 * sky.night).toFixed(3)})`)
    wash.addColorStop(0.6, `rgba(99, 116, 117, ${(0.08 * sky.night).toFixed(3)})`)
    wash.addColorStop(1, 'rgba(99, 116, 117, 0)')
    context.fillStyle = wash
    context.beginPath()
    context.arc(0, 0, 520, 0, TAU)
    context.fill()
    context.restore()

    context.save()
    for (let index = 0; index < 38; index += 1) {
      const x = 250 + seeded(index + 5, 3) * 690
      const y = 18 + seeded(index + 11, 7) * 246
      const twinkle = 0.5 + Math.sin(elapsed * 0.0027 + index * 1.9) * 0.35
      context.fillStyle = `rgba(52, 64, 69, ${(0.36 * sky.night * twinkle).toFixed(3)})`
      context.beginPath()
      context.arc(x, y, 0.65 + seeded(index + 17, 11) * 1.1, 0, TAU)
      context.fill()
    }
    context.restore()
  }

  if (sky.body === 'sun') drawSun(context, sky.x, sky.y, sky.arc)
  if (sky.body === 'moon') drawMoon(context, sky.x, sky.y, sky.arc)
}

/* --------------------------------------------------------------------------
   山
   -------------------------------------------------------------------------- */

const FAR_RIDGE: readonly Pt[] = [
  [0, 333],
  [76, 302],
  [146, 319],
  [205, 279],
  [267, 304],
  [325, 271],
  [383, 295],
  [439, 254],
  [500, 286],
  [559, 245],
  [611, 277],
  [667, 243],
  [728, 281],
  [786, 255],
  [850, 293],
  [915, 265],
  [968, 296],
  [1000, 286],
]

const NEAR_RIDGE: readonly Pt[] = [
  [0, 351],
  [68, 333],
  [130, 344],
  [190, 316],
  [245, 337],
  [300, 309],
  [355, 331],
  [410, 302],
  [461, 272],
  [510, 235],
  [549, 259],
  [571, 296],
  [613, 283],
  [659, 303],
  [710, 287],
  [761, 306],
  [810, 293],
  [862, 323],
  [915, 309],
  [961, 335],
  [1000, 340],
]

function ridgePath(points: readonly Pt[], erosion: number, baseline: number) {
  const path = new Path2D()
  path.moveTo(points[0][0], baseline)
  for (let index = 0; index < points.length; index += 1) {
    const [x, y] = points[index]
    const lowered = y + (baseline - y) * erosion
    path.lineTo(x, lowered)
  }
  path.lineTo(points[points.length - 1][0], baseline)
  path.closePath()
  return path
}

function ridgeLine(points: readonly Pt[], erosion: number, baseline: number) {
  const path = new Path2D()
  points.forEach(([x, y], index) => {
    const lowered = y + (baseline - y) * erosion
    if (index === 0) path.moveTo(x, lowered)
    else path.lineTo(x, lowered)
  })
  return path
}

function drawMountains(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  const erosion = smoothstep(0, WUCHANG_TOTAL_MS, elapsed) * 0.075

  const far = ridgePath(FAR_RIDGE, erosion * 0.65, 362)
  const farFill = context.createLinearGradient(0, 275, 0, 364)
  farFill.addColorStop(0, 'rgba(151, 137, 109, 0.26)')
  farFill.addColorStop(0.65, 'rgba(156, 141, 111, 0.13)')
  farFill.addColorStop(1, 'rgba(156, 141, 111, 0.02)')
  context.fillStyle = farFill
  context.fill(far)
  context.strokeStyle = 'rgba(91, 83, 65, 0.25)'
  context.lineWidth = 1.35
  context.stroke(ridgeLine(FAR_RIDGE, erosion * 0.65, 362))

  const near = ridgePath(NEAR_RIDGE, erosion, 373)
  const nearFill = context.createLinearGradient(0, 250, 0, 390)
  nearFill.addColorStop(0, 'rgba(125, 112, 87, 0.42)')
  nearFill.addColorStop(0.55, 'rgba(147, 129, 97, 0.26)')
  nearFill.addColorStop(1, 'rgba(171, 149, 110, 0.08)')
  context.fillStyle = nearFill
  context.fill(near)
  context.strokeStyle = 'rgba(65, 58, 45, 0.52)'
  context.lineWidth = 1.8
  context.stroke(ridgeLine(NEAR_RIDGE, erosion, 373))

  // 几笔山的皴线——不是等高地貌，只是给山一点身世的纹路
  context.save()
  context.strokeStyle = 'rgba(64, 56, 43, 0.17)'
  context.lineCap = 'round'
  context.lineWidth = 1.25
  for (const [x1, y1, cx, cy, x2, y2] of [
    [510, 251, 495, 286, 467, 323],
    [523, 255, 528, 291, 549, 320],
    [422, 295, 432, 310, 455, 330],
    [613, 295, 629, 313, 642, 341],
    [668, 295, 676, 316, 698, 333],
    [300, 320, 286, 333, 282, 350],
    [760, 295, 773, 312, 788, 331],
    [861, 314, 871, 331, 876, 346],
  ] as const) {
    context.beginPath()
    context.moveTo(x1, y1)
    context.quadraticCurveTo(cx, cy, x2, y2)
    context.stroke()
  }
  context.restore()

  // 山脚一层薄雾，把远近平开
  const mist = context.createLinearGradient(0, 311, 0, 385)
  mist.addColorStop(0, 'rgba(247, 240, 225, 0)')
  mist.addColorStop(0.55, 'rgba(247, 240, 225, 0.24)')
  mist.addColorStop(1, 'rgba(247, 240, 225, 0.04)')
  context.fillStyle = mist
  context.fillRect(0, 310, WORLD_W, 78)
}

function drawGround(context: CanvasRenderingContext2D) {
  const ground = context.createLinearGradient(0, 332, 0, 600)
  ground.addColorStop(0, 'rgba(188, 160, 112, 0)')
  ground.addColorStop(0.24, 'rgba(178, 148, 102, 0.085)')
  ground.addColorStop(1, 'rgba(150, 123, 86, 0.16)')
  context.fillStyle = ground
  context.fillRect(0, 332, WORLD_W, 268)
}

/* --------------------------------------------------------------------------
   河
   -------------------------------------------------------------------------- */

const RIVER_POINTS: readonly Pt[] = [
  [518, 335],
  [527, 357],
  [490, 382],
  [514, 405],
  [482, 434],
  [509, 457],
  [552, 474],
  [574, 496],
  [594, 516],
  [622, 536],
  [653, 556],
  [677, 579],
  [714, 597],
]

interface RiverPoint {
  x: number
  y: number
  nx: number
  ny: number
  t: number
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t
  const t3 = t2 * t
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  )
}

function catmullRomDerivative(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
) {
  const t2 = t * t
  return (
    0.5 *
    (-p0 +
      p2 +
      2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t +
      3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t2)
  )
}

function getRiverPoints(elapsed: number): RiverPoint[] {
  const shift = smoothstep(34000, 79000, elapsed) * 27
  const moved: Pt[] = RIVER_POINTS.map(([x, y]) => [
    x + shift * clamp((y - 405) / 190, 0, 1),
    y,
  ])
  const samples: RiverPoint[] = []
  const steps = 12
  const totalSegments = moved.length - 1

  for (let index = 0; index < totalSegments; index += 1) {
    const p0 = moved[Math.max(0, index - 1)]
    const p1 = moved[index]
    const p2 = moved[index + 1]
    const p3 = moved[Math.min(moved.length - 1, index + 2)]
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps
      const x = catmullRom(p0[0], p1[0], p2[0], p3[0], t)
      const y = catmullRom(p0[1], p1[1], p2[1], p3[1], t)
      const dx = catmullRomDerivative(p0[0], p1[0], p2[0], p3[0], t)
      const dy = catmullRomDerivative(p0[1], p1[1], p2[1], p3[1], t)
      const length = Math.hypot(dx, dy) || 1
      samples.push({
        x,
        y,
        nx: -dy / length,
        ny: dx / length,
        t: (index + step / steps) / totalSegments,
      })
    }
  }
  const last = moved[moved.length - 1]
  samples.push({ x: last[0], y: last[1], nx: 1, ny: 0, t: 1 })
  return samples
}

function drawRiver(
  context: CanvasRenderingContext2D,
  elapsed: number,
  night: number,
) {
  const points = getRiverPoints(elapsed)
  const left: Corner[] = []
  const right: Corner[] = []

  for (const point of points) {
    const halfWidth = 2.6 + point.t * 11.5
    left.push([point.x - point.nx * halfWidth, point.y - point.ny * halfWidth])
    right.push([point.x + point.nx * halfWidth, point.y + point.ny * halfWidth])
  }

  const bank = new Path2D()
  bank.moveTo(left[0][0], left[0][1])
  for (const [x, y] of left.slice(1)) bank.lineTo(x, y)
  for (let index = right.length - 1; index >= 0; index -= 1) {
    bank.lineTo(right[index][0], right[index][1])
  }
  bank.closePath()

  context.save()
  context.strokeStyle = 'rgba(119, 117, 88, 0.14)'
  context.lineWidth = 11
  context.lineJoin = 'round'
  context.stroke(bank)

  const water = context.createLinearGradient(0, 328, 650, 596)
  water.addColorStop(0, `rgba(135, 164, 164, ${(0.26 + night * 0.07).toFixed(3)})`)
  water.addColorStop(0.55, `rgba(116, 147, 150, ${(0.36 + night * 0.06).toFixed(3)})`)
  water.addColorStop(1, `rgba(94, 125, 131, ${(0.42 + night * 0.05).toFixed(3)})`)
  context.fillStyle = water
  context.fill(bank)
  context.strokeStyle = 'rgba(73, 103, 110, 0.42)'
  context.lineWidth = 1.3
  context.stroke(bank)

  // 缓慢流动的水纹
  context.save()
  context.strokeStyle = `rgba(249, 247, 233, ${(0.54 + night * 0.12).toFixed(3)})`
  context.lineWidth = 1.15
  context.lineCap = 'round'
  context.setLineDash([17, 27])
  context.lineDashOffset = -(elapsed * 0.014)
  for (const side of [-1, 1]) {
    const line = new Path2D()
    points.forEach((point, index) => {
      const halfWidth = 2.6 + point.t * 11.5
      const x = point.x + point.nx * halfWidth * 0.34 * side
      const y = point.y + point.ny * halfWidth * 0.34 * side
      if (index === 0) line.moveTo(x, y)
      else line.lineTo(x, y)
    })
    context.stroke(line)
  }
  context.restore()

  // 河的亮边
  context.strokeStyle = 'rgba(250, 249, 239, 0.44)'
  context.lineWidth = 1
  context.beginPath()
  const last = points[points.length - 1]
  context.moveTo(last.x - last.nx * 14, last.y - last.ny * 14)
  for (let index = points.length - 2; index >= Math.max(0, points.length - 20); index -= 1) {
    const point = points[index]
    const halfWidth = 2.6 + point.t * 11.5
    context.lineTo(point.x - point.nx * halfWidth, point.y - point.ny * halfWidth)
  }
  context.stroke()
  context.restore()
}

/* --------------------------------------------------------------------------
   树与草
   -------------------------------------------------------------------------- */

function drawTree(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  growth: number,
) {
  if (growth <= 0.002) return
  context.save()
  context.translate(x, baseY)
  context.scale(growth, growth)

  // 树干
  context.strokeStyle = 'rgba(77, 57, 39, 0.86)'
  context.lineWidth = 3.5 / Math.max(growth, 0.25)
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(0, 0)
  context.bezierCurveTo(-2, -13, 3, -22, 0, -34)
  context.stroke()
  context.lineWidth = 2.2 / Math.max(growth, 0.25)
  context.beginPath()
  context.moveTo(0, -21)
  context.quadraticCurveTo(-9, -27, -13, -36)
  context.moveTo(1, -26)
  context.quadraticCurveTo(10, -31, 13, -42)
  context.stroke()

  // 树冠由几块淡淡的墨绿叠成
  const leaves = context.createRadialGradient(-4, -43, 3, 0, -38, 30)
  leaves.addColorStop(0, 'rgba(127, 136, 103, 0.7)')
  leaves.addColorStop(0.56, 'rgba(108, 120, 94, 0.49)')
  leaves.addColorStop(1, 'rgba(130, 133, 99, 0.05)')
  context.fillStyle = leaves
  context.beginPath()
  context.ellipse(-9, -38, 22, 16, -0.24, 0, TAU)
  context.ellipse(10, -43, 19, 16, 0.17, 0, TAU)
  context.ellipse(0, -53, 18, 16, 0, 0, TAU)
  context.ellipse(-1, -33, 19, 13, 0, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(68, 79, 62, 0.22)'
  context.lineWidth = 1.1
  context.beginPath()
  context.ellipse(-9, -38, 22, 16, -0.24, 0, TAU)
  context.stroke()
  context.beginPath()
  context.ellipse(10, -43, 19, 16, 0.17, 0, TAU)
  context.stroke()
  context.restore()
}

function drawGrass(
  context: CanvasRenderingContext2D,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  context.save()
  context.globalAlpha *= alpha
  context.strokeStyle = 'rgba(100, 112, 79, 0.55)'
  context.lineWidth = 1.3
  context.lineCap = 'round'
  const sway = Math.sin(elapsed * 0.0013) * 1.2
  for (let index = 0; index < 16; index += 1) {
    const x = 639 + seeded(index + 41, 13) * 93
    const y = 489 + seeded(index + 51, 19) * 14
    context.beginPath()
    context.moveTo(x, y)
    context.quadraticCurveTo(x + 2, y - 5, x + sway * (index % 2 ? 1 : -1), y - 10)
    context.stroke()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   房屋
   -------------------------------------------------------------------------- */

interface HouseOptions {
  width: number
  wallH: number
  roofH: number
  build: number
  age: number
  collapse: number
  lit: number
  couplets: number
  annex: number
}

function drawRoof(
  context: CanvasRenderingContext2D,
  width: number,
  wallH: number,
  roofH: number,
  age: number,
) {
  const hw = width / 2
  const eave = hw + 8
  const ridge = hw * 0.72
  const sag = age * 4
  const ridgeY = -wallH - roofH + sag
  const eaveY = -wallH

  const roof = new Path2D()
  roof.moveTo(-eave, eaveY)
  roof.quadraticCurveTo(-hw * 0.86, -wallH - roofH * 0.36, -ridge, ridgeY)
  roof.lineTo(ridge, ridgeY)
  roof.quadraticCurveTo(hw * 0.86, -wallH - roofH * 0.36, eave, eaveY)
  roof.quadraticCurveTo(hw + 7, eaveY + 4, eave, eaveY + 4)
  roof.lineTo(-eave, eaveY + 4)
  roof.quadraticCurveTo(-eave - 7, eaveY + 4, -eave, eaveY)
  roof.closePath()
  const fill = context.createLinearGradient(0, ridgeY, 0, eaveY + 3)
  fill.addColorStop(0, 'rgba(89, 77, 61, 0.96)')
  fill.addColorStop(0.56, 'rgba(73, 64, 52, 0.97)')
  fill.addColorStop(1, 'rgba(55, 49, 41, 0.96)')
  context.fillStyle = fill
  context.fill(roof)
  context.strokeStyle = 'rgba(38, 33, 27, 0.8)'
  context.lineWidth = 1.5
  context.stroke(roof)

  // 瓦垄
  context.save()
  context.clip(roof)
  context.strokeStyle = 'rgba(44, 37, 29, 0.38)'
  context.lineWidth = 1
  for (let index = 0; index < 9; index += 1) {
    const t = index / 8
    const topX = lerp(-ridge, ridge, t)
    const bottomX = lerp(-eave, eave, t)
    context.beginPath()
    context.moveTo(topX, ridgeY + 1)
    context.quadraticCurveTo(
      lerp(topX, bottomX, 0.56),
      lerp(ridgeY, eaveY, 0.49),
      bottomX,
      eaveY + 3,
    )
    context.stroke()
  }
  context.strokeStyle = 'rgba(227, 211, 179, 0.13)'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(-ridge + 3, ridgeY + 3)
  context.quadraticCurveTo(0, ridgeY - 1 + sag * 0.4, ridge - 3, ridgeY + 3)
  context.stroke()
  context.restore()

  // 屋脊
  context.strokeStyle = 'rgba(39, 34, 28, 0.83)'
  context.lineWidth = Math.max(2, roofH * 0.07)
  context.beginPath()
  context.moveTo(-ridge - 5, ridgeY + 1)
  context.quadraticCurveTo(0, ridgeY - 2, ridge + 5, ridgeY + 1)
  context.stroke()

  // 经年的屋面缺了几片瓦
  if (age > 0.25) {
    context.save()
    context.clip(roof)
    context.fillStyle = `rgba(237, 226, 204, ${(0.22 * age).toFixed(3)})`
    for (let index = 0; index < 4; index += 1) {
      const x = -hw * 0.6 + seeded(index + 4, 23) * hw * 1.2
      const y = ridgeY + roofH * (0.29 + seeded(index + 8, 31) * 0.5)
      context.beginPath()
      context.ellipse(x, y, 3 + seeded(index + 12, 41) * 4, 1.3, 0.2, 0, TAU)
      context.fill()
    }
    context.restore()
  }
}

function drawHouse(
  context: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  options: HouseOptions,
) {
  const { width, wallH, roofH, build, age, collapse, lit, couplets, annex } = options
  if (build <= 0.002) return
  const hw = width / 2
  const fullHeight = wallH + roofH + 11

  // 屋倒：屋子矮下去、斜一点，再淡去
  const standing = 1 - smoothstep(0.08, 0.68, collapse)
  context.save()
  context.translate(cx, baseY)
  if (collapse > 0.002) {
    context.translate(0, collapse * 4)
    context.rotate(collapse * 0.014)
    context.scale(1, 1 - collapse * 0.18)
  }
  context.globalAlpha *= standing

  context.save()
  context.beginPath()
  context.rect(-width - 24, -fullHeight - 28, width * 2 + 48, (fullHeight + 28) * build)
  context.clip()

  // 地上的淡影
  context.fillStyle = 'rgba(97, 80, 57, 0.17)'
  context.beginPath()
  context.ellipse(0, 3, hw + 11, 5, 0, 0, TAU)
  context.fill()

  // 墙
  const wall = context.createLinearGradient(0, -wallH, 0, 2)
  wall.addColorStop(0, age > 0.5 ? 'rgba(230, 217, 194, 0.96)' : 'rgba(235, 220, 193, 0.97)')
  wall.addColorStop(1, 'rgba(194, 165, 127, 0.9)')
  context.fillStyle = wall
  context.beginPath()
  context.moveTo(-hw + 1, 0)
  context.lineTo(-hw + 2.5, -wallH)
  context.lineTo(hw - 2.5, -wallH)
  context.lineTo(hw - 1, 0)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(75, 57, 41, 0.58)'
  context.lineWidth = 1.35
  context.stroke()

  // 木构架
  context.strokeStyle = 'rgba(88, 64, 44, age > 0.5 ? 0.62 : 0.72)'
  context.lineWidth = 2
  for (const postX of [-hw + 4, -hw * 0.42, hw * 0.43, hw - 4]) {
    context.beginPath()
    context.moveTo(postX, 0)
    context.lineTo(postX, -wallH)
    context.stroke()
  }
  context.beginPath()
  context.moveTo(-hw + 2, -wallH)
  context.lineTo(hw - 2, -wallH)
  context.stroke()

  // 门
  const doorW = Math.max(7, width * 0.17)
  const doorH = wallH * 0.63
  const doorY = -doorH
  context.fillStyle = 'rgba(61, 47, 37, 0.92)'
  context.beginPath()
  context.rect(-doorW / 2, doorY, doorW, doorH)
  context.fill()
  context.strokeStyle = 'rgba(45, 34, 26, 0.75)'
  context.lineWidth = 1.4
  context.stroke()
  if (lit > 0.02) {
    context.fillStyle = `rgba(227, 174, 97, ${(lit * 0.24).toFixed(3)})`
    context.fillRect(-doorW / 2 + 1, doorY + doorH * 0.24, doorW - 2, doorH * 0.7)
  }

  // 窗：夜里亮一盏灯
  const winW = Math.max(6, width * 0.17)
  const winH = wallH * 0.29
  const winX = width * 0.22
  const winY = -wallH * 0.67
  if (lit > 0.02) {
    const windowGlow = context.createRadialGradient(
      winX + winW / 2,
      winY + winH / 2,
      1,
      winX + winW / 2,
      winY + winH / 2,
      31,
    )
    windowGlow.addColorStop(0, `rgba(232, 170, 86, ${(0.27 * lit).toFixed(3)})`)
    windowGlow.addColorStop(1, 'rgba(232, 170, 86, 0)')
    context.fillStyle = windowGlow
    context.fillRect(winX - 28, winY - 28, winW + 56, winH + 56)
  }
  context.fillStyle =
    lit > 0.02
      ? `rgba(222, 168, 92, ${(0.28 + lit * 0.65).toFixed(3)})`
      : 'rgba(96, 82, 62, 0.62)'
  context.fillRect(winX, winY, winW, winH)
  context.strokeStyle = 'rgba(66, 49, 35, 0.76)'
  context.lineWidth = 1.15
  context.strokeRect(winX, winY, winW, winH)
  context.beginPath()
  context.moveTo(winX + winW / 2, winY)
  context.lineTo(winX + winW / 2, winY + winH)
  context.moveTo(winX, winY + winH / 2)
  context.lineTo(winX + winW, winY + winH / 2)
  context.stroke()

  // 门旁红纸
  if (couplets > 0.01) {
    const stripW = Math.max(1.5, width * 0.027)
    const stripY = -wallH * 0.63
    const stripH = wallH * 0.4
    context.fillStyle = `rgba(173, 76, 56, ${(0.9 * couplets).toFixed(3)})`
    for (const side of [-1, 1]) {
      context.fillRect(side * (doorW / 2 + 3.5) - stripW / 2, stripY, stripW, stripH)
    }
    context.fillRect(-doorW * 0.46, -wallH * 0.68, doorW * 0.92, stripW * 0.82)
    if (couplets > 0.5) {
      context.fillStyle = `rgba(188, 113, 73, ${(0.8 * couplets).toFixed(3)})`
      context.save()
      context.translate(0, doorY + doorH * 0.43)
      context.rotate(Math.PI / 4)
      context.fillRect(-stripW * 0.54, -stripW * 0.54, stripW * 1.08, stripW * 1.08)
      context.restore()
    }
  }

  // 经年的裂痕与水渍
  if (age > 0.05) {
    context.strokeStyle = `rgba(82, 62, 43, ${(0.35 * age).toFixed(3)})`
    context.lineWidth = 0.9
    context.beginPath()
    context.moveTo(-hw * 0.65, -wallH * 0.82)
    context.lineTo(-hw * 0.61, -wallH * 0.61)
    context.lineTo(-hw * 0.67, -wallH * 0.5)
    context.moveTo(-hw * 0.61, -wallH * 0.61)
    context.lineTo(-hw * 0.52, -wallH * 0.58)
    context.moveTo(hw * 0.62, -wallH * 0.54)
    context.lineTo(hw * 0.59, -wallH * 0.35)
    context.lineTo(hw * 0.63, -wallH * 0.2)
    context.stroke()
    const stain = context.createLinearGradient(0, -wallH, 0, -wallH * 0.55)
    stain.addColorStop(0, `rgba(99, 81, 57, ${(0.16 * age).toFixed(3)})`)
    stain.addColorStop(1, 'rgba(99, 81, 57, 0)')
    context.fillStyle = stain
    context.fillRect(-hw + 2, -wallH, width - 4, wallH * 0.48)
  }

  // 屋侧添的一间小屋
  if (annex > 0.002) {
    context.save()
    context.translate(hw - 1, 0)
    context.scale(1, annex)
    const annexW = width * 0.33
    const annexWall = wallH * 0.76
    const annexRoof = roofH * 0.71
    const fill = context.createLinearGradient(0, -annexWall, 0, 0)
    fill.addColorStop(0, 'rgba(228, 214, 188, 0.94)')
    fill.addColorStop(1, 'rgba(190, 161, 121, 0.88)')
    context.fillStyle = fill
    context.fillRect(0, -annexWall, annexW, annexWall)
    context.strokeStyle = 'rgba(76, 58, 42, 0.57)'
    context.lineWidth = 1.3
    context.strokeRect(0, -annexWall, annexW, annexWall)
    context.strokeStyle = 'rgba(86, 62, 43, 0.68)'
    context.lineWidth = 1.7
    context.beginPath()
    context.moveTo(annexW * 0.22, 0)
    context.lineTo(annexW * 0.22, -annexWall)
    context.moveTo(0, -annexWall)
    context.lineTo(annexW, -annexWall)
    context.stroke()
    context.fillStyle = 'rgba(72, 61, 49, 0.95)'
    context.beginPath()
    context.moveTo(annexW + 8, -annexWall)
    context.quadraticCurveTo(annexW * 0.6, -annexWall - annexRoof * 0.55, annexW * 0.1, -annexWall - annexRoof)
    context.lineTo(-6, -annexWall - annexRoof)
    context.quadraticCurveTo(4, -annexWall - annexRoof * 0.52, -8, -annexWall)
    context.closePath()
    context.fill()
    context.strokeStyle = 'rgba(43, 36, 28, 0.8)'
    context.lineWidth = 1.4
    context.stroke()
    // 小窗
    context.fillStyle = 'rgba(93, 78, 58, 0.65)'
    context.fillRect(annexW * 0.48, -annexWall * 0.68, annexW * 0.25, annexWall * 0.27)
    context.strokeStyle = 'rgba(65, 48, 34, 0.7)'
    context.lineWidth = 0.9
    context.strokeRect(annexW * 0.48, -annexWall * 0.68, annexW * 0.25, annexWall * 0.27)
    context.restore()
  }

  drawRoof(context, width, wallH, roofH, age)

  // 烟囱
  const chimneyX = hw * 0.42
  const chimneyTop = -wallH - roofH * 0.66
  context.fillStyle = 'rgba(84, 64, 44, 0.88)'
  context.fillRect(chimneyX, chimneyTop, width * 0.08, roofH * 0.4)
  context.fillStyle = 'rgba(196, 169, 131, 0.95)'
  context.fillRect(chimneyX - 1.5, chimneyTop - 2, width * 0.08 + 3, 2.6)

  context.restore()
  context.restore()

  // 倒下来的屋顶与墙土
  if (collapse > 0.02) {
    drawRuin(context, cx, baseY, width, collapse)
  }
}

function drawRuin(
  context: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  width: number,
  collapse: number,
) {
  const alpha = smoothstep(0.18, 0.92, collapse)
  if (alpha <= 0.002) return
  const hw = width / 2

  context.save()
  context.translate(cx, baseY)
  context.globalAlpha *= alpha

  // 土堆
  const heap = context.createLinearGradient(0, -20, 0, 4)
  heap.addColorStop(0, 'rgba(126, 108, 79, 0.72)')
  heap.addColorStop(1, 'rgba(152, 129, 91, 0.4)')
  context.fillStyle = heap
  context.beginPath()
  context.moveTo(-hw - 17, 1)
  context.quadraticCurveTo(-hw * 0.75, -18, -hw * 0.37, -15)
  context.quadraticCurveTo(-hw * 0.09, -26, hw * 0.18, -16)
  context.quadraticCurveTo(hw * 0.54, -24, hw * 0.69, -11)
  context.quadraticCurveTo(hw + 12, -6, hw + 19, 2)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(80, 66, 48, 0.48)'
  context.lineWidth = 1.2
  context.stroke()

  // 没倒完的一截墙
  context.fillStyle = 'rgba(222, 205, 175, 0.62)'
  context.beginPath()
  context.moveTo(-hw * 0.61, 0)
  context.lineTo(-hw * 0.62, -17)
  context.lineTo(-hw * 0.5, -20)
  context.lineTo(-hw * 0.44, -13)
  context.lineTo(-hw * 0.34, -15)
  context.lineTo(-hw * 0.31, 0)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(82, 64, 45, 0.5)'
  context.lineWidth = 1
  context.stroke()

  // 塌下来的梁与瓦
  context.strokeStyle = 'rgba(74, 56, 37, 0.83)'
  context.lineCap = 'round'
  context.lineWidth = 3.1
  context.beginPath()
  context.moveTo(-hw * 0.36, -12)
  context.lineTo(hw * 0.38, -3)
  context.stroke()
  context.lineWidth = 2.2
  context.beginPath()
  context.moveTo(-hw * 0.1, -18)
  context.lineTo(hw * 0.55, -7)
  context.stroke()
  context.beginPath()
  context.moveTo(-hw * 0.27, -8)
  context.lineTo(-hw * 0.44, -19)
  context.stroke()
  context.lineWidth = 2.7
  context.beginPath()
  context.moveTo(-hw * 0.06, 2)
  context.lineTo(hw * 0.6, 2)
  context.stroke()

  context.strokeStyle = 'rgba(65, 55, 43, 0.78)'
  context.lineWidth = 1
  for (let index = 0; index < 6; index += 1) {
    const x = -hw * 0.25 + seeded(index + 13, 11) * hw * 0.9
    const y = -5 - seeded(index + 17, 19) * 11
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + 8, y - 3)
    context.lineTo(x + 13, y)
    context.stroke()
  }

  context.strokeStyle = 'rgba(95, 109, 77, 0.66)'
  context.lineWidth = 1.2
  for (let index = 0; index < 8; index += 1) {
    const x = -hw * 0.55 + seeded(index + 29, 23) * hw * 1.1
    context.beginPath()
    context.moveTo(x, 0)
    context.quadraticCurveTo(x + 2, -5, x + (index % 2 ? 4 : -2), -9)
    context.stroke()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   人
   -------------------------------------------------------------------------- */

interface PersonOptions {
  alpha: number
  age: number
  tone: number
}

function drawPerson(
  context: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  options: PersonOptions,
) {
  const { alpha, age, tone } = options
  if (alpha <= 0.002 || height <= 0.5) return
  context.save()
  context.translate(x, baseY)
  context.globalAlpha *= alpha
  context.rotate(age * 0.045)

  const headRadius = height * 0.095
  const headY = -height * 0.82
  const shoulderY = -height * 0.69
  const hemY = -height * 0.16

  context.fillStyle = 'rgba(83, 65, 47, 0.13)'
  context.beginPath()
  context.ellipse(0, 1, height * 0.18, height * 0.025, 0, 0, TAU)
  context.fill()

  context.strokeStyle = 'rgba(52, 43, 34, 0.82)'
  context.lineWidth = Math.max(1, height * 0.058)
  context.lineCap = 'round'
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * height * 0.055, hemY)
    context.lineTo(side * height * 0.07, -height * 0.035)
    context.stroke()
  }

  const clothes = ['#4d5448', '#5c5547', '#6b5f4d'][tone % 3]
  context.fillStyle = clothes
  context.beginPath()
  context.moveTo(-height * 0.145, shoulderY)
  context.quadraticCurveTo(-height * 0.18, -height * 0.42, -height * 0.16, hemY)
  context.lineTo(height * 0.16, hemY)
  context.quadraticCurveTo(height * 0.18, -height * 0.42, height * 0.145, shoulderY)
  context.quadraticCurveTo(0, shoulderY - height * 0.05, -height * 0.145, shoulderY)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(46, 40, 32, 0.62)'
  context.lineWidth = Math.max(0.8, height * 0.03)
  context.stroke()

  // 手臂
  context.strokeStyle = 'rgba(61, 55, 45, 0.75)'
  context.lineWidth = Math.max(1, height * 0.045)
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * height * 0.13, shoulderY + height * 0.04)
    context.quadraticCurveTo(
      side * height * 0.19,
      -height * 0.45,
      side * height * 0.16,
      -height * 0.27,
    )
    context.stroke()
  }

  context.fillStyle = '#cba781'
  context.beginPath()
  context.arc(0, headY, headRadius, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(78, 56, 38, 0.66)'
  context.lineWidth = Math.max(0.8, height * 0.026)
  context.stroke()

  // 头发：黑发到白发
  context.save()
  context.beginPath()
  context.arc(0, headY, headRadius, 0, TAU)
  context.clip()
  context.fillStyle = age > 0.55 ? 'rgba(163, 155, 139, 0.94)' : 'rgba(55, 43, 32, 0.96)'
  context.beginPath()
  context.ellipse(0, headY - headRadius * 0.55, headRadius * 1.15, headRadius * 0.85, 0, 0, TAU)
  context.fill()
  context.restore()

  context.restore()
}

function drawPeople(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  // 第一代：来到河边起屋的两个人
  const foundersAlpha =
    smoothstep(6600, 7900, elapsed) * (1 - smoothstep(47000, 51500, elapsed))
  const foundersAge = smoothstep(35000, 47500, elapsed)
  const arriving = 1 - smoothstep(6500, 9000, elapsed)
  const founderShift = -arriving * 46
  if (foundersAlpha > 0.002) {
    drawPerson(context, 653 + founderShift, 491, 29, {
      alpha: foundersAlpha,
      age: foundersAge,
      tone: 0,
    })
    drawPerson(context, 675 + founderShift, 491, 28, {
      alpha: foundersAlpha,
      age: foundersAge,
      tone: 2,
    })
  }

  // 邻家的孩子：先是一个小影子，后来长高；成家时走到新屋
  const childBorn = smoothstep(18700, 19600, elapsed)
  const childHeight = 6 + 21 * smoothstep(18700, 40000, elapsed)
  const childMove = smoothstep(31700, 34500, elapsed)
  if (childBorn > 0.002) {
    drawPerson(
      context,
      lerp(701, 784, childMove),
      lerp(491, 471, childMove),
      childHeight,
      {
        alpha: childBorn,
        age: smoothstep(59000, 77000, elapsed) * 0.8,
        tone: 1,
      },
    )
  }

  // 成家的那一位，在第二间屋前
  const spouseAlpha = smoothstep(32500, 35000, elapsed)
  if (spouseAlpha > 0.002) {
    drawPerson(context, 812, 470, 26, {
      alpha: spouseAlpha,
      age: smoothstep(52000, 75000, elapsed) * 0.8,
      tone: 2,
    })
  }

  // 新屋里又添的孩子
  const secondChild = smoothstep(45000, 46200, elapsed)
  const secondHeight = 6 + 19 * smoothstep(45000, 78000, elapsed)
  if (secondChild > 0.002) {
    drawPerson(context, 797, 472, secondHeight, {
      alpha: secondChild,
      age: 0,
      tone: 0,
    })
  }
}

/* --------------------------------------------------------------------------
   炊烟
   -------------------------------------------------------------------------- */

function drawSmoke(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsed: number,
  strength: number,
) {
  if (strength <= 0.002) return
  context.save()
  context.fillStyle = 'rgba(189, 175, 151, 0.34)'
  for (let index = 0; index < 5; index += 1) {
    const t = (elapsed * 0.00015 + index * 0.23) % 1
    const px = x + Math.sin(t * 6.5 + index * 2.3) * (3 + t * 10) + t * 12
    const py = y - t * 56
    const size = 2.5 + t * 8
    context.globalAlpha = strength * Math.sin(Math.PI * t) * (1 - t * 0.3)
    context.beginPath()
    context.ellipse(px, py, size, size * 0.9, 0.25, 0, TAU)
    context.fill()
  }
  context.restore()
}

function featherSceneEdges(
  context: CanvasRenderingContext2D,
  layout: WuChangLayout,
) {
  const x0 = layout.offsetX
  const y0 = layout.offsetY
  const w = layout.viewW * layout.scale
  const h = layout.viewH * layout.scale
  const edgeX = layout.wide
    ? Math.min(70, w * 0.07)
    : Math.min(22, w * 0.055)
  const edgeY = Math.min(34, h * 0.055)
  if (edgeX <= 0 || edgeY <= 0) return

  context.save()
  context.globalCompositeOperation = 'destination-out'

  const horizontal = context.createLinearGradient(x0, 0, x0 + edgeX, 0)
  horizontal.addColorStop(0, 'rgba(0, 0, 0, 1)')
  horizontal.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = horizontal
  context.fillRect(x0, y0, edgeX, h)

  const horizontalRight = context.createLinearGradient(x0 + w, 0, x0 + w - edgeX, 0)
  horizontalRight.addColorStop(0, 'rgba(0, 0, 0, 1)')
  horizontalRight.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = horizontalRight
  context.fillRect(x0 + w - edgeX, y0, edgeX, h)

  const vertical = context.createLinearGradient(0, y0, 0, y0 + edgeY)
  vertical.addColorStop(0, 'rgba(0, 0, 0, 1)')
  vertical.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = vertical
  context.fillRect(x0, y0, w, edgeY)

  const verticalBottom = context.createLinearGradient(0, y0 + h, 0, y0 + h - edgeY)
  verticalBottom.addColorStop(0, 'rgba(0, 0, 0, 1)')
  verticalBottom.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = verticalBottom
  context.fillRect(x0, y0 + h - edgeY, w, edgeY)

  context.restore()
}

/* --------------------------------------------------------------------------
   整幅画
   -------------------------------------------------------------------------- */

export function drawWuChangScene(
  context: CanvasRenderingContext2D,
  layout: WuChangLayout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)

  context.save()
  context.translate(
    layout.offsetX - layout.viewX * layout.scale,
    layout.offsetY - layout.viewY * layout.scale,
  )
  context.scale(layout.scale, layout.scale)
  context.beginPath()
  context.rect(layout.viewX, layout.viewY, layout.viewW, layout.viewH)
  context.clip()

  const sky = getSky(elapsed)
  drawSky(context, elapsed, sky)
  drawMountains(context, elapsed)
  drawGround(context)

  const night = sky.night
  drawRiver(context, elapsed, night)

  // 屋边的树：起了屋之后才栽下，后来长得很高了
  drawTree(context, 622, 494, smoothstep(19000, 52000, elapsed))

  const house1Build = smoothstep(6900, 13400, elapsed)
  const house1Age = smoothstep(40500, 56000, elapsed)
  const house1Collapse = smoothstep(56500, 66500, elapsed)
  const house1Annex = smoothstep(19600, 24500, elapsed)
  const house1Couplets =
    1 -
    smoothstep(40500, 51000, elapsed) * 0.78 -
    smoothstep(56500, 62000, elapsed) * 0.22
  const house1Lit =
    night *
    (1 - smoothstep(46000, 50500, elapsed)) *
    smoothstep(8000, 11000, elapsed)

  drawHouse(context, 680, 486, {
    width: 82,
    wallH: 34,
    roofH: 24,
    build: house1Build,
    age: house1Age,
    collapse: house1Collapse,
    lit: house1Lit,
    couplets: Math.max(0, house1Couplets),
    annex: house1Annex,
  })

  const house2Build = smoothstep(31700, 37200, elapsed)
  const house2Age = smoothstep(52000, 79000, elapsed) * 0.72
  drawHouse(context, 792, 468, {
    width: 64,
    wallH: 29,
    roofH: 19,
    build: house2Build,
    age: house2Age,
    collapse: 0,
    lit: night * smoothstep(36000, 39000, elapsed),
    couplets: 0.96 - house2Age * 0.4,
    annex: 0,
  })

  drawGrass(context, elapsed, smoothstep(60000, 67500, elapsed))

  drawPeople(context, elapsed)

  const smoke1 =
    smoothstep(12000, 15000, elapsed) * (1 - smoothstep(46000, 50000, elapsed))
  const smoke2 =
    smoothstep(36000, 40000, elapsed) * (1 - smoothstep(74000, 79000, elapsed) * 0.25)
  drawSmoke(context, 680 + 17, 486 - 47, elapsed, smoke1)
  drawSmoke(context, 792 + 13, 468 - 38, elapsed, smoke2)

  context.restore()
  featherSceneEdges(context, layout)
}
