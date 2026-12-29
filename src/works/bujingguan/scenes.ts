export interface BuJingLayout {
  width: number
  height: number
  dpr: number
  wide: boolean
  centerX: number
  centerY: number
  figureHeight: number
  scale: number
}

/** 净相 → 薄皮 → 流动 → 九想 → 不取 */
export const PHASE_STARTS = [0, 6500, 13500, 21500, 30500] as const

/**
 * 写实版用更慢的节奏：尤其把九想从 9 秒拉长到 22 秒，
 * 每一想约 2.44 秒，不至于一跳而过。
 */
export const REAL_PHASE_STARTS = [0, 8500, 19500, 32500, 54500] as const

export function phaseAt(
  elapsed: number,
  starts: readonly number[] = PHASE_STARTS,
) {
  if (elapsed < starts[1]) return 0
  if (elapsed < starts[2]) return 1
  if (elapsed < starts[3]) return 2
  if (elapsed < starts[4]) return 3
  return 4
}

/**
 * 写实版只把阶段表拉长，画面内部仍按原来的 0–38 秒写定。
 * 这里把真实耗时分段映射回写实版的画面时间：前四幕按各自比例，
 * 第五幕不再拉伸，让「不取」的收束保持原来的四秒左右。
 */
export function realSceneElapsed(elapsed: number) {
  const phase = phaseAt(elapsed, REAL_PHASE_STARTS)
  if (phase === 4) {
    return PHASE_STARTS[4] + (elapsed - REAL_PHASE_STARTS[4])
  }
  const scale =
    (PHASE_STARTS[phase + 1] - PHASE_STARTS[phase]) /
    (REAL_PHASE_STARTS[phase + 1] - REAL_PHASE_STARTS[phase])
  return PHASE_STARTS[phase] + (elapsed - REAL_PHASE_STARTS[phase]) * scale
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'

const BODY_PARTS = [
  '发',
  '毛',
  '爪',
  '齿',
  '皮',
  '肉',
  '筋',
  '骨',
  '髓',
  '肾',
  '心',
  '肝',
  '膜',
  '脾',
  '肺',
  '肠',
  '肠膜',
  '胃',
  '粪',
  '脑',
  '胆',
  '痰',
  '脓',
  '血',
  '汗',
  '脂',
  '泪',
  '腻',
  '唾',
  '涕',
  '关节液',
  '尿',
] as const

const NINE_THOUGHTS = [
  '新死',
  '青瘀',
  '脓血',
  '绛汁',
  '虫食',
  '筋缠',
  '骨散',
  '白骨',
  '烧灰',
] as const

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

export function computeBuJingLayout(
  width: number,
  height: number,
  dpr: number,
): BuJingLayout {
  const wide = width >= 900
  const contentWidth = Math.min(width, 1280)
  const contentLeft = (width - contentWidth) / 2
  const figureHeight = wide
    ? Math.min(height * 0.64, width * 0.38)
    : Math.min(height * 0.6, width * 0.92)

  return {
    width,
    height,
    dpr,
    wide,
    centerX: wide ? contentLeft + contentWidth * 0.63 : width / 2,
    centerY: height * (wide ? 0.49 : 0.55),
    figureHeight,
    scale: figureHeight / 592,
  }
}

export interface FigurePaths {
  torso: Path2D
  arm: Path2D
  head: Path2D
  neck: Path2D
  foot: Path2D
}

let cachedPaths: FigurePaths | null = null

/** 与第四图共用的那具人形；此处不画眼鼻，只留完全无表情的身体。 */
export function getFigurePaths(): FigurePaths {
  if (cachedPaths) return cachedPaths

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

  cachedPaths = { torso, arm, head, neck, foot }
  return cachedPaths
}

export function setFigureTransform(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  breath = 1,
) {
  // 原路径的纵向中点约在 y = -6；把它对到 centerY 上。
  context.translate(layout.centerX, layout.centerY + layout.scale * 6)
  context.scale(layout.scale * breath, layout.scale * breath)
}

export function figureBreath(elapsed: number) {
  return 1 + Math.sin(elapsed * 0.0009) * 0.0035
}

export function drawAmbient(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
) {
  const { centerX: cx, centerY: cy, figureHeight: fh } = layout
  const haloAlpha = 1 - 0.45 * smoothstep(21500, 30500, elapsed)
  const halo = context.createRadialGradient(
    cx,
    cy - fh * 0.06,
    fh * 0.05,
    cx,
    cy - fh * 0.02,
    fh * 0.64,
  )
  halo.addColorStop(0, `rgba(205, 166, 115, ${(0.19 * haloAlpha).toFixed(3)})`)
  halo.addColorStop(0.5, `rgba(205, 166, 115, ${(0.075 * haloAlpha).toFixed(3)})`)
  halo.addColorStop(1, 'rgba(205, 166, 115, 0)')
  context.fillStyle = halo
  context.fillRect(cx - fh * 0.75, cy - fh * 0.7, fh * 1.5, fh * 1.4)

  // 脚下一点灰影
  const breath = Math.sin(elapsed * 0.0009) * 0.0025
  context.save()
  context.fillStyle = 'rgba(99, 80, 58, 0.12)'
  context.beginPath()
  context.ellipse(
    cx,
    cy + fh * 0.493,
    fh * (0.235 + breath),
    fh * 0.024,
    0,
    0,
    TAU,
  )
  context.fill()
  context.restore()
}

function drawSkinFill(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  fillAlpha: number,
) {
  if (fillAlpha <= 0.002) return
  const paths = getFigurePaths()
  context.save()
  context.globalAlpha *= fillAlpha
  setFigureTransform(context, layout, figureBreath(elapsed))

  const wash = context.createLinearGradient(-90, -300, 90, 300)
  wash.addColorStop(0, 'rgba(214, 163, 124, 0.38)')
  wash.addColorStop(0.48, 'rgba(231, 188, 150, 0.42)')
  wash.addColorStop(1, 'rgba(186, 137, 101, 0.3)')
  context.fillStyle = wash
  context.fill(paths.torso)
  context.fill(paths.neck)
  context.fill(paths.head)
  for (const side of [-1, 1]) {
    context.save()
    context.scale(side, 1)
    context.fill(paths.arm)
    context.fill(paths.foot)
    context.restore()
  }

  // 一点胸口与肩头的柔光，让“薄皮”不是一块平涂
  const light = context.createRadialGradient(-17, -137, 3, -14, -97, 120)
  light.addColorStop(0, 'rgba(255, 237, 211, 0.22)')
  light.addColorStop(1, 'rgba(255, 237, 211, 0)')
  context.fillStyle = light
  context.fill(paths.torso)
  context.restore()
}

function drawSkinOutline(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  lineAlpha: number,
) {
  if (lineAlpha <= 0.002) return
  const paths = getFigurePaths()
  context.save()
  context.globalAlpha *= lineAlpha
  setFigureTransform(context, layout, figureBreath(elapsed))
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.strokeStyle = 'rgba(55, 40, 30, 0.86)'
  context.lineWidth = Math.max(2.2, 1.7 / layout.scale)
  context.stroke(paths.torso)
  context.stroke(paths.neck)
  context.stroke(paths.head)
  for (const side of [-1, 1]) {
    context.save()
    context.scale(side, 1)
    context.stroke(paths.arm)
    context.stroke(paths.foot)
    context.restore()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   三十二身分：身体不是实心的一尊像，是许多名字聚在一起
   -------------------------------------------------------------------------- */

function drawBodyWords(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  const paths = getFigurePaths()
  const fontSize = Math.max(14, 10.5 / layout.scale)
  const rowGap = fontSize * 1.45
  const colGap = fontSize * 2.32

  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))
  context.clip(paths.torso)
  context.font = `500 ${fontSize}px ${SERIF}`
  context.fillStyle = 'rgba(79, 57, 38, 0.76)'
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  for (let index = 0; index < BODY_PARTS.length; index += 1) {
    const column = Math.floor(index / 11)
    const row = index % 11
    const x = (column - 1) * colGap
    const y = -168 + row * rowGap
    context.fillText(BODY_PARTS[index], x, y)
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   白骨：不画脓血，用留白、墨线与一点赭色
   -------------------------------------------------------------------------- */

export function drawSkeleton(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))
  context.strokeStyle = 'rgba(63, 46, 33, 0.84)'
  context.fillStyle = 'rgba(51, 37, 27, 0.76)'
  context.lineCap = 'round'
  context.lineJoin = 'round'

  // 颅骨
  context.lineWidth = 4
  context.beginPath()
  context.ellipse(0, -256, 33, 42, 0, 0, TAU)
  context.stroke()
  context.lineWidth = 3
  context.beginPath()
  context.moveTo(-22, -231)
  context.lineTo(-18, -216)
  context.quadraticCurveTo(0, -207, 18, -216)
  context.lineTo(22, -231)
  context.stroke()
  context.fillStyle = 'rgba(57, 42, 30, 0.18)'
  context.beginPath()
  context.ellipse(-13, -263, 8, 10, 0.13, 0, TAU)
  context.fill()
  context.beginPath()
  context.ellipse(13, -263, 8, 10, -0.13, 0, TAU)
  context.fill()
  context.fillStyle = 'rgba(51, 37, 27, 0.7)'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(0, -257)
  context.lineTo(-5, -242)
  context.lineTo(1, -244)
  context.lineTo(5, -241)
  context.stroke()
  for (let tooth = -2; tooth <= 2; tooth += 1) {
    context.beginPath()
    context.moveTo(tooth * 6.4, -232)
    context.lineTo(tooth * 6.4, -220)
    context.stroke()
  }
  context.beginPath()
  context.moveTo(-18, -226)
  context.lineTo(18, -226)
  context.stroke()

  // 颈骨与锁骨
  context.lineWidth = 2.8
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * 12, -216)
    context.lineTo(side * 15, -181)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 4, -172)
    context.quadraticCurveTo(side * 29, -174, side * 61, -160)
    context.stroke()
    context.beginPath()
    context.arc(side * 64, -158, 4.8, 0, TAU)
    context.fill()
  }

  // 脊柱
  context.lineWidth = 3.6
  context.beginPath()
  context.moveTo(0, -207)
  context.bezierCurveTo(3, -128, -3, -15, 0, 109)
  context.stroke()
  context.lineWidth = 1.6
  for (let y = -196; y < 104; y += 15) {
    context.beginPath()
    context.moveTo(-7, y)
    context.quadraticCurveTo(0, y - 2, 7, y)
    context.stroke()
  }

  // 肋骨
  context.lineWidth = 2.3
  for (let rib = 0; rib < 5; rib += 1) {
    const y = -163 + rib * 15
    const reach = 60 - rib * 4
    for (const side of [-1, 1]) {
      context.beginPath()
      context.moveTo(side * 5, y)
      context.bezierCurveTo(
        side * reach * 0.34,
        y - 8,
        side * reach * 0.84,
        y - 2,
        side * reach,
        y + 12,
      )
      context.stroke()
    }
  }

  // 两臂
  for (const side of [-1, 1]) {
    context.lineWidth = 3.3
    context.beginPath()
    context.moveTo(side * 65, -158)
    context.quadraticCurveTo(side * 83, -96, side * 82, -46)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 82, -46)
    context.lineTo(side * 75, 64)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 75, 65)
    context.lineTo(side * 64, 84)
    context.stroke()
    context.lineWidth = 1.9
    context.beginPath()
    context.moveTo(side * 75, 65)
    context.lineTo(side * 71, 89)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 78, 64)
    context.lineTo(side * 79, 85)
    context.stroke()
    context.lineWidth = 1.6
    context.beginPath()
    context.arc(side * 82, -46, 5.2, 0, TAU)
    context.stroke()
  }

  // 骨盆
  for (const side of [-1, 1]) {
    context.lineWidth = 3.5
    context.beginPath()
    context.moveTo(side * 7, 105)
    context.bezierCurveTo(
      side * 27,
      98,
      side * 50,
      115,
      side * 51,
      138,
    )
    context.bezierCurveTo(side * 50, 155, side * 34, 164, side * 22, 146)
    context.stroke()
    context.lineWidth = 1.8
    context.beginPath()
    context.moveTo(side * 11, 115)
    context.quadraticCurveTo(side * 30, 123, side * 33, 144)
    context.stroke()
  }
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(-8, 104)
  context.lineTo(0, 119)
  context.lineTo(8, 104)
  context.stroke()

  // 腿骨与足骨
  for (const side of [-1, 1]) {
    context.lineWidth = 3.6
    context.beginPath()
    context.moveTo(side * 32, 143)
    context.quadraticCurveTo(side * 35, 174, side * 37, 194)
    context.stroke()
    context.lineWidth = 1.7
    context.beginPath()
    context.arc(side * 37, 196, 5.5, 0, TAU)
    context.stroke()
    context.lineWidth = 3.1
    context.beginPath()
    context.moveTo(side * 37, 201)
    context.lineTo(side * 31, 258)
    context.stroke()
    context.lineWidth = 1.8
    context.beginPath()
    context.moveTo(side * 43, 201)
    context.lineTo(side * 37, 258)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 31, 260)
    context.lineTo(side * 44, 272)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 46, 275)
    context.lineTo(side * 55, 277)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 44, 278)
    context.lineTo(side * 55, 283)
    context.stroke()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   一呼一吸、一饭一水：身体不是仓库，是一间客舍
   -------------------------------------------------------------------------- */

type Point = readonly [number, number]

interface FlowPath {
  points: readonly [Point, Point, Point, Point]
  color: string
}

const FLOW_PATHS: readonly FlowPath[] = [
  {
    points: [
      [-185, -232],
      [-120, -262],
      [-52, -252],
      [0, -228],
    ],
    color: 'rgba(119, 91, 57, 0.78)',
  },
  {
    points: [
      [175, -80],
      [125, -112],
      [67, -58],
      [0, 4],
    ],
    color: 'rgba(119, 91, 57, 0.78)',
  },
  {
    points: [
      [-18, 332],
      [-24, 255],
      [18, 163],
      [0, 70],
    ],
    color: 'rgba(119, 91, 57, 0.78)',
  },
  {
    points: [
      [0, 66],
      [65, 105],
      [132, 131],
      [168, 216],
    ],
    color: 'rgba(99, 121, 105, 0.82)',
  },
  {
    points: [
      [0, -76],
      [-66, -96],
      [-128, -42],
      [-166, 32],
    ],
    color: 'rgba(99, 121, 105, 0.82)',
  },
  {
    points: [
      [0, -268],
      [28, -303],
      [73, -330],
      [125, -350],
    ],
    color: 'rgba(99, 121, 105, 0.82)',
  },
]

function cubicPoint(
  a: Point,
  b: Point,
  c: Point,
  d: Point,
  t: number,
): Point {
  const mt = 1 - t
  return [
    mt * mt * mt * a[0] +
      3 * mt * mt * t * b[0] +
      3 * mt * t * t * c[0] +
      t * t * t * d[0],
    mt * mt * mt * a[1] +
      3 * mt * mt * t * b[1] +
      3 * mt * t * t * c[1] +
      t * t * t * d[1],
  ]
}

function drawFlow(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  const flowTime = Math.max(0, elapsed - PHASE_STARTS[2])

  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout)
  context.lineCap = 'round'

  for (let p = 0; p < FLOW_PATHS.length; p += 1) {
    const flow = FLOW_PATHS[p]
    const [a, b, c, d] = flow.points

    // 很淡的路线，只让人看见东西从哪里来、到哪里去
    context.save()
    context.strokeStyle = 'rgba(95, 74, 49, 0.11)'
    context.lineWidth = 1.2
    context.setLineDash([3, 8])
    context.beginPath()
    context.moveTo(a[0], a[1])
    context.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1])
    context.stroke()
    context.restore()

    for (let dot = 0; dot < 5; dot += 1) {
      const t =
        (flowTime * 0.00016 + dot / 5 + p * 0.17) % 1
      const point = cubicPoint(a, b, c, d, t)
      const fade = Math.sin(Math.PI * t) ** 0.7
      context.save()
      context.globalAlpha *= fade
      context.fillStyle = flow.color
      context.beginPath()
      context.arc(point[0], point[1], 2.5 + seeded(dot + p * 5, 3) * 1.5, 0, TAU)
      context.fill()
      context.restore()
    }
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   九想：名字在画旁一一走过；身体自己不必被画成血腥的标本
   -------------------------------------------------------------------------- */

export function drawNineThoughts(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  const x = layout.centerX + layout.figureHeight * 0.315
  const top = layout.centerY - layout.figureHeight * 0.265
  const fontSize = clamp(layout.figureHeight * 0.025, 10.5, 13.5)
  const gap = fontSize * 1.55
  const active = clamp(
    Math.floor((elapsed - PHASE_STARTS[3]) / 1000),
    0,
    NINE_THOUGHTS.length - 1,
  )

  context.save()
  context.globalAlpha *= alpha
  context.textAlign = 'left'
  context.textBaseline = 'middle'
  context.font = `500 ${fontSize * 0.78}px ${SERIF}`
  context.fillStyle = 'rgba(112, 84, 60, 0.62)'
  context.fillText('九 想', x, top - fontSize * 1.7)

  for (let index = 0; index < NINE_THOUGHTS.length; index += 1) {
    const y = top + index * gap
    const isActive = index === active
    if (isActive) {
      context.fillStyle = '#ad4c38'
      context.beginPath()
      context.arc(x - fontSize * 0.9, y, fontSize * 0.2, 0, TAU)
      context.fill()
    }
    context.font = `${isActive ? 600 : 500} ${fontSize}px ${SERIF}`
    context.fillStyle = isActive
      ? 'rgba(173, 76, 56, 0.95)'
      : 'rgba(76, 59, 43, 0.4)'
    context.fillText(NINE_THOUGHTS[index], x, y)
  }
  context.restore()
}

export function drawAsh(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
) {
  const age = elapsed - 28600
  if (age <= 0) return
  const alpha =
    smoothstep(28600, 30500, elapsed) *
    (1 - smoothstep(33200, 37000, elapsed))
  if (alpha <= 0.002) return

  context.save()
  for (let index = 0; index < 34; index += 1) {
    const life = (age * 0.00016 + seeded(index + 3, 7)) % 1
    const x =
      layout.centerX +
      (seeded(index + 8, 5) - 0.5) * layout.figureHeight * 0.42 +
      Math.sin(life * 6 + index) * layout.figureHeight * 0.018
    const y =
      layout.centerY +
      layout.figureHeight * 0.33 -
      life * layout.figureHeight * 0.54
    const dotAlpha = Math.sin(Math.PI * life) * 0.58
    context.fillStyle = `rgba(103, 87, 67, ${(dotAlpha * alpha).toFixed(3)})`
    context.beginPath()
    context.arc(x, y, 0.9 + seeded(index + 17, 9) * 1.5, 0, TAU)
    context.fill()
  }
  context.restore()
}

export function drawBuJingScene(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)

  const fillAlpha = 1 - smoothstep(6500, 10800, elapsed)
  const lineAlpha = 1 - 0.62 * smoothstep(21500, 29000, elapsed)
  const labelAlpha =
    smoothstep(7100, 11000, elapsed) *
    (1 - 0.58 * smoothstep(13500, 16600, elapsed)) *
    (1 - smoothstep(21500, 24200, elapsed))
  const flowAlpha =
    smoothstep(13500, 15800, elapsed) *
    (1 - smoothstep(21500, 23800, elapsed))
  let boneAlpha =
    smoothstep(7500, 12500, elapsed) * 0.16 +
    smoothstep(22000, 26800, elapsed) * 0.84
  boneAlpha *= 1 - 0.74 * smoothstep(28500, 38500, elapsed)
  const listAlpha =
    smoothstep(21500, 22600, elapsed) *
    (1 - smoothstep(30300, 32000, elapsed))

  drawAmbient(context, layout, elapsed)
  drawSkinFill(context, layout, elapsed, fillAlpha)
  drawSkeleton(context, layout, elapsed, boneAlpha)
  drawBodyWords(context, layout, elapsed, labelAlpha)
  drawSkinOutline(context, layout, elapsed, lineAlpha)
  drawFlow(context, layout, elapsed, flowAlpha)
  drawNineThoughts(context, layout, elapsed, listAlpha)
  drawAsh(context, layout, elapsed)
}
