import {
  CUT_LOG_ROW,
  STATE_CONTOURS,
  STATE_NAMES,
  TIMBER_LOG_TARGET,
  drawAxe,
  drawContour,
  drawEarthMound,
  drawFire,
  drawFirewood,
  drawFloatingLeaves,
  drawLog,
  drawMatureTree,
  drawPersonFigure,
  drawPersonWithBowl,
  drawPlane,
  drawRiceBowl,
  drawSaw,
  drawSeal,
  drawStovePot,
  drawTable,
  drawTableCracks,
  drawTimber,
  drawWoodBoard,
  drawWoodChips,
} from './scenes'

export interface V2Layout {
  width: number
  height: number
  dpr: number
  wide: boolean
  cx: number
  groundY: number
  scale: number
}

/** 树→材→桌→柴→饭→人→土→芽→大树；最后一段把新树还回原树，接回开头成轮。 */
export const V2_PHASE_STARTS = [
  0, 9000, 18000, 26000, 35000, 43000, 51000, 58000,
] as const

export const V2_CYCLE = 65000

export function wrapV2(elapsed: number) {
  const t = elapsed % V2_CYCLE
  return t < 0 ? t + V2_CYCLE : t
}

export function v2PhaseAt(elapsed: number) {
  const t = wrapV2(elapsed)
  for (let index = 7; index >= 0; index -= 1) {
    if (t >= V2_PHASE_STARTS[index]) return index
  }
  return 0
}

export function v2PhaseProgress(t: number, phase: number) {
  if (phase >= 7) {
    const start = V2_PHASE_STARTS[7]
    return clamp((t - start) / (V2_CYCLE - start), 0, 1)
  }
  return clamp(
    (t - V2_PHASE_STARTS[phase]) /
      (V2_PHASE_STARTS[phase + 1] - V2_PHASE_STARTS[phase]),
    0,
    1,
  )
}

/** 每段的相线、名印起止：out=旧相灭，in=新相生，seal=名印钤下。 */
const MARK_WINDOWS = [
  { outA: 0.26, outB: 0.46, inA: 0.68, inB: 0.94, sealA: 0.74 },
  { outA: 0.08, outB: 0.28, inA: 0.64, inB: 0.94, sealA: 0.7 },
  { outA: 0.16, outB: 0.4, inA: 0.64, inB: 0.92, sealA: 0.7 },
  { outA: 0.18, outB: 0.42, inA: 0.62, inB: 0.92, sealA: 0.68 },
  { outA: 0.3, outB: 0.52, inA: 0.66, inB: 0.94, sealA: 0.72 },
  { outA: 0.46, outB: 0.72, inA: 0.8, inB: 0.98, sealA: 0.86 },
  { outA: 0.32, outB: 0.56, inA: 0.66, inB: 0.93, sealA: 0.72 },
] as const

/** 当下的相名：旧相已灭、新相未成的那一截，没有相名，返回 null。 */
export function v2NameAt(elapsed: number): string | null {
  const t = wrapV2(elapsed)
  const phase = v2PhaseAt(t)
  if (phase >= 7) return STATE_NAMES[7]
  const p = v2PhaseProgress(t, phase)
  const mark = MARK_WINDOWS[phase]
  if (p < (mark.outA + mark.outB) / 2) return STATE_NAMES[phase]
  if (p > mark.inA + 0.04) return STATE_NAMES[phase + 1]
  return null
}

const TAU = Math.PI * 2
const STATE_ANCHOR = { x: 1.08, y: -0.96 } as const

type Rgb = readonly [number, number, number]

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

/** 两头为 0、中间为 1 的平滑窗，保证每段首尾都能和下一段接上。 */
function window(p: number, a: number, b: number, c: number, d: number) {
  return smoothstep(a, b, p) * (1 - smoothstep(c, d, p))
}

function easeOutCubic(t: number) {
  const u = 1 - clamp(t, 0, 1)
  return 1 - u * u * u
}

/** 落定时的微回弹，用来越过 1 一点点再收住。 */
function settle(t: number) {
  const c1 = 1.4
  const c3 = c1 + 1
  const u = clamp(t, 0, 1) - 1
  return 1 + c3 * u * u * u + c1 * u * u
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

export function computeV2Layout(
  width: number,
  height: number,
  dpr: number,
): V2Layout {
  const wide = width >= 900
  const scale = wide
    ? Math.min(width * 0.36, height * 0.3)
    : Math.min(width * 0.37, height * 0.275)
  const contentWidth = Math.min(width, 1280)
  const contentLeft = (width - contentWidth) / 2
  return {
    width,
    height,
    dpr,
    wide,
    cx: wide ? contentLeft + contentWidth * 0.54 : width / 2,
    groundY: height * 0.55 + scale * 0.6,
    scale,
  }
}

/* --------------------------------------------------------------------------
   一片纸色：天色只随一轮的时辰缓缓转一点，不按段换底
   -------------------------------------------------------------------------- */

const PAPER_TOP: Rgb = [247, 242, 227]
const PAPER_BOTTOM: Rgb = [226, 226, 203]
const WARM_TOP: Rgb = [247, 237, 217]
const WARM_BOTTOM: Rgb = [232, 216, 187]
const GREEN_TOP: Rgb = [245, 243, 225]
const GREEN_BOTTOM: Rgb = [216, 224, 197]

function paletteAt(t: number) {
  const c = t / V2_CYCLE
  // 灶火在「柴灭饭生」时最暖；「土灭树生」时纸色微微转青
  const warm =
    smoothstep(0.24, 0.4, c) * (1 - smoothstep(0.5, 0.66, c))
  const green =
    smoothstep(0.74, 0.84, c) * (1 - smoothstep(0.9, 0.99, c))
  let top = mixColor(PAPER_TOP, WARM_TOP, warm)
  let bottom = mixColor(PAPER_BOTTOM, WARM_BOTTOM, warm)
  top = mixColor(top, GREEN_TOP, green)
  bottom = mixColor(bottom, GREEN_BOTTOM, green)
  return { top, bottom, warm, green }
}

function drawPaper(
  context: CanvasRenderingContext2D,
  layout: V2Layout,
  elapsed: number,
  t: number,
) {
  const { width, height, cx, groundY, scale } = layout
  const { top, bottom, warm } = paletteAt(t)

  const paper = context.createLinearGradient(0, 0, 0, height)
  paper.addColorStop(0, rgba(top))
  paper.addColorStop(0.58, rgba(mixColor(top, bottom, 0.42)))
  paper.addColorStop(1, rgba(bottom))
  context.fillStyle = paper
  context.fillRect(0, 0, width, height)

  // 一团很淡的日色，像旧纸上的天光
  const bloomX = cx + scale * 0.18
  const bloomY = groundY - scale * 1.08
  const bloom = context.createRadialGradient(
    bloomX,
    bloomY,
    0,
    bloomX,
    bloomY,
    scale * 2.35,
  )
  const breathe = 0.9 + 0.1 * Math.sin(elapsed * 0.00055)
  bloom.addColorStop(
    0,
    `rgba(255, 248, 224, ${(0.5 * breathe).toFixed(3)})`,
  )
  bloom.addColorStop(0.42, 'rgba(255, 245, 215, 0.18)')
  bloom.addColorStop(1, 'rgba(255, 245, 215, 0)')
  context.fillStyle = bloom
  context.fillRect(0, 0, width, height)

  // 纸纤维与旧痕
  context.save()
  for (let index = 0; index < 120; index += 1) {
    const x = seeded(index + 11, 7) * width
    const y = seeded(index + 17, 13) * height
    const length = 3 + seeded(index + 3, 19) * 13
    const angle = (seeded(index + 29, 23) - 0.5) * 0.6
    context.strokeStyle = `rgba(111, 91, 59, ${(
      0.03 +
      seeded(index + 37, 31) * 0.065
    ).toFixed(3)})`
    context.lineWidth = 0.7 + seeded(index + 41, 43) * 0.7
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
    context.stroke()
  }
  context.restore()

  // 光里慢慢浮动的尘埃
  context.save()
  for (let index = 0; index < 15; index += 1) {
    const speed = 0.004 + seeded(index + 7, 5) * 0.005
    const x = (seeded(index + 51, 3) * width + elapsed * speed + width) % width
    const y =
      groundY -
      scale * (0.32 + seeded(index + 59, 9) * 1.3) +
      Math.sin(elapsed * 0.0006 + index) * 5
    const radius = 0.8 + seeded(index + 63, 15) * 1.6
    const alpha =
      0.1 + seeded(index + 67, 29) * 0.13 + Math.sin(elapsed * 0.0009 + index * 1.7) * 0.035
    context.fillStyle = `rgba(255, 248, 226, ${Math.max(0, alpha).toFixed(3)})`
    context.beginPath()
    context.arc(x, y, radius, 0, TAU)
    context.fill()
  }
  context.restore()

  // 天上一枚淡日，暖时稍亮
  const sunX = width * (layout.wide ? 0.79 : 0.8)
  const sunY = height * (layout.wide ? 0.17 : 0.16)
  const r = Math.max(18, Math.min(width, height) * 0.043)
  const halo = context.createRadialGradient(sunX, sunY, r * 0.2, sunX, sunY, r * 5.4)
  const haloAlpha = 0.2 + warm * 0.12
  halo.addColorStop(0, `rgba(213, 174, 108, ${(haloAlpha * breathe).toFixed(3)})`)
  halo.addColorStop(0.34, `rgba(213, 174, 108, ${((haloAlpha * 0.42) * breathe).toFixed(3)})`)
  halo.addColorStop(1, 'rgba(213, 174, 108, 0)')
  context.fillStyle = halo
  context.fillRect(sunX - r * 6, sunY - r * 6, r * 12, r * 12)

  context.save()
  context.beginPath()
  context.arc(sunX, sunY, r, 0, TAU)
  const sun = context.createRadialGradient(
    sunX - r * 0.28,
    sunY - r * 0.3,
    r * 0.12,
    sunX,
    sunY,
    r,
  )
  sun.addColorStop(0, '#fdf7e6')
  sun.addColorStop(0.62, rgba(mixColor([240, 226, 197], [240, 217, 172], warm)))
  sun.addColorStop(1, rgba(mixColor([208, 183, 136], [205, 172, 116], warm)))
  context.fillStyle = sun
  context.fill()
  context.strokeStyle = 'rgba(136, 106, 66, 0.28)'
  context.lineWidth = 1
  context.stroke()
  context.restore()

  // 远山：两条几乎看不清的淡墨
  context.save()
  for (let layer = 0; layer < 2; layer += 1) {
    context.beginPath()
    context.moveTo(-20, groundY + 2)
    const base = groundY - scale * (0.14 + layer * 0.075)
    for (let x = -20; x <= width + 20; x += 22) {
      const wave = x * 0.007 + layer * 1.7
      const y =
        base -
        Math.sin(wave) * scale * 0.038 -
        Math.sin(wave * 0.43 + 0.7) * scale * 0.034
      context.lineTo(x, y)
    }
    context.lineTo(width + 20, groundY + 2)
    context.closePath()
    context.fillStyle =
      layer === 0 ? 'rgba(112, 122, 98, 0.16)' : 'rgba(92, 108, 88, 0.12)'
    context.fill()
  }
  context.restore()
}

function drawGroundStrokes(
  context: CanvasRenderingContext2D,
  layout: V2Layout,
  elapsed: number,
) {
  const { width, cx, groundY, scale } = layout
  const horizon = groundY

  // 田野：地平线以下一层很淡的青灰，把地和水一样托起来
  const field = context.createLinearGradient(0, horizon, 0, layout.height)
  field.addColorStop(0, 'rgba(168, 170, 143, 0.2)')
  field.addColorStop(0.4, 'rgba(151, 157, 131, 0.26)')
  field.addColorStop(1, 'rgba(124, 131, 109, 0.34)')
  context.fillStyle = field
  context.fillRect(0, horizon, width, layout.height - horizon)

  // 远处的两笔地平
  context.save()
  for (let line = 0; line < 2; line += 1) {
    context.beginPath()
    for (let x = -10; x <= width + 10; x += 18) {
      const y =
        horizon +
        line * 3 +
        Math.sin(x * 0.007 + 0.7) * 1.2 +
        Math.sin(x * 0.017 + line) * 0.7
      if (x === -10) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.strokeStyle =
      line === 0 ? 'rgba(96, 98, 70, 0.3)' : 'rgba(96, 98, 70, 0.12)'
    context.lineWidth = line === 0 ? 1.15 : 0.8
    context.stroke()
  }
  context.restore()

  // 地上的草与草间的风
  const grassSize = scale * 0.1
  drawGrassTuft(context, cx - scale * 1.1, groundY, grassSize, elapsed, 3)
  drawGrassTuft(context, cx - scale * 0.98, groundY + 2, grassSize * 0.7, elapsed, 8)
  drawGrassTuft(context, cx + scale * 1.0, groundY + 1, grassSize * 0.8, elapsed, 5)
  drawGrassTuft(context, cx + scale * 1.12, groundY + 2, grassSize, elapsed, 12)
  drawGrassTuft(context, cx - scale * 0.62, groundY + 5, grassSize * 0.5, elapsed, 21)
  drawGrassTuft(context, cx + scale * 0.74, groundY + 4, grassSize * 0.55, elapsed, 17)

  // 近处几笔淡淡的田垄
  context.save()
  context.lineCap = 'round'
  for (let index = 0; index < 16; index += 1) {
    const x = seeded(index + 5, 11) * width
    const y = horizon + (0.05 + seeded(index + 9, 17) * 0.3) * (layout.height - horizon)
    const length = 10 + seeded(index + 21, 7) * 32
    const sway = Math.sin(elapsed * 0.0005 + index * 1.3) * 2
    context.strokeStyle = `rgba(84, 90, 68, ${(
      0.05 +
      seeded(index + 31, 5) * 0.08
    ).toFixed(3)})`
    context.lineWidth = 0.8
    context.beginPath()
    context.moveTo(x, y)
    context.quadraticCurveTo(x + length * 0.5, y - 1.4 + sway * 0.4, x + length, y + 0.6)
    context.stroke()
  }
  context.restore()

  // 与物相接的一团很淡的影
  context.save()
  context.translate(cx, groundY + 4)
  context.scale(1, 0.19)
  const shadow = context.createRadialGradient(0, 0, 0, 0, 0, scale * 1.06)
  shadow.addColorStop(0, 'rgba(73, 53, 32, 0.24)')
  shadow.addColorStop(0.62, 'rgba(73, 53, 32, 0.09)')
  shadow.addColorStop(1, 'rgba(73, 53, 32, 0)')
  context.fillStyle = shadow
  context.beginPath()
  context.arc(0, 0, scale * 1.06, 0, TAU)
  context.fill()
  context.restore()
}

function drawGrassTuft(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number,
  seed: number,
) {
  context.save()
  context.strokeStyle = 'rgba(86, 91, 58, 0.52)'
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

/* --------------------------------------------------------------------------
   新芽：从土丘上长起来的细树
   -------------------------------------------------------------------------- */

function drawSapling(
  context: CanvasRenderingContext2D,
  elapsed: number,
  growth: number,
  baseY: number,
) {
  if (growth <= 0.002) return
  context.save()
  context.translate(0, baseY)
  const g = clamp(growth, 0, 2)
  const breeze = Math.sin(elapsed * 0.0008) * 0.012 * g

  // 细干：底细尖，微微弯
  const height = 0.95 * g
  const trunk = context.createLinearGradient(-0.04 * g, 0, 0.04 * g, 0)
  trunk.addColorStop(0, '#6d5335')
  trunk.addColorStop(0.5, '#8a6c48')
  trunk.addColorStop(1, '#5f462c')
  context.fillStyle = trunk
  context.beginPath()
  context.moveTo(-0.032 * g, 0)
  context.quadraticCurveTo(-0.03 * g + breeze * 0.35, -height * 0.5, 0.02 * g + breeze, -height)
  context.quadraticCurveTo(0.03 * g + breeze * 0.6, -height * 0.5, 0.03 * g, 0)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(62, 43, 25, 0.34)'
  context.lineWidth = 0.008 * g
  context.stroke()

  // 枝
  context.strokeStyle = '#654a31'
  context.lineCap = 'round'
  const branches = [
    { y: 0.46, dir: -1, reach: 0.3 },
    { y: 0.62, dir: 1, reach: 0.27 },
    { y: 0.8, dir: -1, reach: 0.2 },
  ] as const
  for (const branch of branches) {
    const by = -height * branch.y
    const reach = branch.reach * g * (0.7 + 0.3 * smoothstep(0.2, 0.8, branch.y))
    context.lineWidth = 0.02 * g
    context.beginPath()
    context.moveTo(0.005 * g + breeze * branch.y * 0.6, by)
    context.quadraticCurveTo(
      branch.dir * reach * 0.55,
      by - reach * 0.35,
      branch.dir * reach + breeze * 1.2,
      by - reach * 0.62,
    )
    context.stroke()
  }

  // 新叶：一簇一簇，随枝轻摆
  const leaves = [
    { x: -0.29, y: -0.63, rx: 0.115, ry: 0.056, a: -0.5, tint: '#93aa76' },
    { x: -0.2, y: -0.55, rx: 0.1, ry: 0.05, a: 0.28, tint: '#86a06c' },
    { x: 0.27, y: -0.76, rx: 0.115, ry: 0.055, a: 0.42, tint: '#8ba470' },
    { x: 0.16, y: -0.7, rx: 0.095, ry: 0.048, a: -0.3, tint: '#9bb184' },
    { x: -0.17, y: -0.93, rx: 0.1, ry: 0.05, a: -0.42, tint: '#8ea673' },
    { x: 0.02, y: -height, rx: 0.12, ry: 0.058, a: 0.06, tint: '#9db486' },
    { x: -0.07, y: -height + 0.12, rx: 0.085, ry: 0.042, a: 0.5, tint: '#a6bb8d' },
  ] as const
  const leafScale = g
  for (let index = 0; index < leaves.length; index += 1) {
    const leaf = leaves[index]
    const appear = smoothstep(0.02, 0.13, g)
    if (appear <= 0.01) continue
    const sway = breeze * (1.2 + index * 0.12)
    context.save()
    context.translate(leaf.x * leafScale + sway, leaf.y * leafScale)
    context.rotate(leaf.a + Math.sin(elapsed * 0.0011 + index * 1.4) * 0.05)
    context.globalAlpha *= appear
    const wash = context.createLinearGradient(0, -leaf.ry * leafScale, 0, leaf.ry * leafScale)
    wash.addColorStop(0, '#b9cc9b')
    wash.addColorStop(0.55, leaf.tint)
    wash.addColorStop(1, '#6d8557')
    context.fillStyle = wash
    context.beginPath()
    context.ellipse(0, 0, leaf.rx * leafScale, leaf.ry * leafScale, 0, 0, TAU)
    context.fill()
    context.strokeStyle = 'rgba(72, 96, 56, 0.34)'
    context.lineWidth = 0.009 * leafScale
    context.beginPath()
    context.moveTo(-leaf.rx * leafScale * 0.7, 0)
    context.quadraticCurveTo(0, -leaf.ry * leafScale * 0.32, leaf.rx * leafScale * 0.7, 0)
    context.stroke()
    context.restore()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   八段因缘：树 → 材 → 桌 → 柴 → 饭 → 人 → 土 → 芽 → 大树
   -------------------------------------------------------------------------- */

function drawTreeToTimber(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  // ① 树立着被锯：树身摇晃，锯子在缺口来回。② 树倒，树冠淡去。
  // ③ 倒下的长干被横锯成三截。④ 三截木料滚成一叠，落定时微微一沉。
  const treeAlpha = 1 - smoothstep(0.38, 0.54, p)
  const treeLean = smoothstep(0.2, 0.44, p) * 0.44
  if (treeAlpha > 0.002) {
    context.save()
    context.globalAlpha *= treeAlpha
    context.rotate(treeLean)
    const shrink = 1 - smoothstep(0.18, 0.44, p) * 0.06
    context.scale(shrink, shrink)
    drawMatureTree(context, elapsed)
    context.restore()
  }

  drawFloatingLeaves(context, p, 3, 14, -1.43, 0.82)

  const fellSawAlpha = smoothstep(0.03, 0.12, p) * (1 - smoothstep(0.36, 0.46, p))
  if (fellSawAlpha > 0.002) {
    context.save()
    context.globalAlpha *= fellSawAlpha
    drawSaw(
      context,
      0.08 + Math.sin(p * TAU * 4.4) * 0.075,
      -0.27,
      Math.sin(p * TAU * 4.4),
    )
    context.restore()
  }

  const longAlpha = smoothstep(0.44, 0.56, p) * (1 - smoothstep(0.62, 0.72, p))
  if (longAlpha > 0.002) {
    context.save()
    context.globalAlpha *= longAlpha
    drawLog(context, 0.04, -0.215, 1.58, 0.215, 7, 0)
    const cutProgress = smoothstep(0.54, 0.68, p)
    context.strokeStyle = 'rgba(61, 42, 24, 0.66)'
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

  const cutSawAlpha = smoothstep(0.53, 0.6, p) * (1 - smoothstep(0.7, 0.79, p))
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

  const piecesAlpha = smoothstep(0.62, 0.74, p)
  if (piecesAlpha > 0.002) {
    const stackRaw = smoothstep(0.77, 0.95, p)
    const stack = stackRaw <= 0 ? 0 : settle(stackRaw)
    context.save()
    context.globalAlpha *= piecesAlpha
    for (let index = 0; index < 3; index += 1) {
      const from = CUT_LOG_ROW[index]
      const to = TIMBER_LOG_TARGET[index]
      const land = 1 - stackRaw
      drawLog(
        context,
        lerp(from.x, to.x, stack),
        lerp(from.y, to.y, stack) - land * 0.012,
        lerp(from.len, to.len, stack),
        lerp(from.h, to.h, stack),
        from.seed,
        lerp(from.tilt, to.tilt, stack) + land * (index === 1 ? 0.026 : 0),
      )
    }
    context.restore()
    if (stackRaw > 0.86) {
      // 落定后的一点木屑
      context.save()
      context.globalAlpha *= smoothstep(0.88, 1, p)
      context.strokeStyle = 'rgba(183, 145, 89, 0.5)'
      context.lineWidth = 0.013
      for (let index = 0; index < 9; index += 1) {
        const x = 0.45 + index * 0.055
        const y = -0.035 + (index % 3) * 0.014
        context.beginPath()
        context.moveTo(x, y)
        context.quadraticCurveTo(x + 0.035, y - 0.03, x + 0.06, y + 0.015)
        context.stroke()
      }
      context.restore()
    }
  }

  const dust = smoothstep(0.12, 0.28, p) * (1 - smoothstep(0.84, 0.98, p))
  if (dust > 0.002) {
    context.save()
    context.globalAlpha *= dust
    for (let index = 0; index < 22; index += 1) {
      const dx = 0.12 + seeded(index + 5, 3) * 0.48
      const dy = -0.27 + seeded(index + 9, 13) * 0.15 + (p - 0.24) * 0.2
      context.fillStyle = 'rgba(208, 173, 117, 0.7)'
      context.beginPath()
      context.ellipse(dx, dy, 0.012, 0.005, index * 0.9, 0, TAU)
      context.fill()
    }
    context.restore()
  }
}

function drawTimberToTable(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  void elapsed
  const timberAlpha = 1 - smoothstep(0.1, 0.29, p)
  if (timberAlpha > 0.002) {
    context.save()
    context.globalAlpha *= timberAlpha
    context.translate(0, 0.03 * smoothstep(0.08, 0.3, p))
    drawTimber(context)
    context.restore()
  }

  // 先把木料破成：一张桌面、四条桌腿。
  const partsIn = smoothstep(0.13, 0.31, p)
  const partsOut = 1 - smoothstep(0.56, 0.76, p)
  const partsAlpha = partsIn * partsOut
  const assembly = easeOutCubic(smoothstep(0.52, 0.82, p))
  if (partsAlpha > 0.002) {
    context.save()
    context.globalAlpha *= partsAlpha
    drawWoodBoard(context, 0, lerp(-0.66, -0.58, assembly), 1.38, 0.2, -0.008)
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

  const cutSawAlpha = smoothstep(0.02, 0.08, p) * (1 - smoothstep(0.15, 0.26, p))
  if (cutSawAlpha > 0.002) {
    context.save()
    context.globalAlpha *= cutSawAlpha
    context.translate(0.22, -0.32)
    context.scale(0.62, 0.62)
    drawSaw(context, 0, Math.sin(p * TAU * 4) * 0.025, Math.sin(p * TAU * 4))
    context.restore()
  }

  // 刨桌面：刨花一卷一卷翻起来
  const planeAlpha = smoothstep(0.24, 0.34, p) * (1 - smoothstep(0.5, 0.64, p))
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
    context.save()
    context.globalAlpha *= planeAlpha
    for (let index = 0; index < 11; index += 1) {
      const curlX = -0.46 + seeded(index + 23, 7) * 0.92
      const curlY =
        -0.78 + seeded(index + 27, 11) * 0.14 + Math.sin(p * 5 + index) * 0.025
      context.strokeStyle = 'rgba(191, 150, 92, 0.6)'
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

  // 桌面落下来，四条腿对上去，拼成一张桌；最后一沉。
  const tableAlpha = smoothstep(0.58, 0.84, p)
  if (tableAlpha > 0.002) {
    const landed = settle(smoothstep(0.58, 0.94, p))
    context.save()
    context.globalAlpha *= tableAlpha
    context.translate(0, 0.055 * (1 - tableAlpha))
    const scale = 0.968 + tableAlpha * 0.032 * landed
    context.scale(scale, scale)
    drawTable(context, smoothstep(0.56, 0.8, p))
    context.restore()
  }
}

function drawTableToFirewood(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  void elapsed
  const tableAlpha = 1 - smoothstep(0.2, 0.48, p)
  if (tableAlpha > 0.002) {
    context.save()
    context.globalAlpha *= tableAlpha
    context.rotate(-smoothstep(0.22, 0.5, p) * 0.02)
    context.translate(0, smoothstep(0.24, 0.5, p) * 0.04)
    drawTable(context)
    drawTableCracks(context, p)
    context.restore()
  }

  const axeAlpha = smoothstep(0.24, 0.36, p) * (1 - smoothstep(0.58, 0.72, p))
  if (axeAlpha > 0.002) {
    context.save()
    context.globalAlpha *= axeAlpha
    drawAxe(
      context,
      -0.9 + Math.sin(clamp((p - 0.26) / 0.28, 0, 1) * Math.PI) * 0.92,
    )
    context.restore()
  }

  const firewoodAlpha = smoothstep(0.36, 0.72, p)
  if (firewoodAlpha > 0.002) {
    const ease = settle(smoothstep(0.36, 0.86, p))
    context.save()
    context.globalAlpha *= firewoodAlpha
    context.translate(0, 0.075 * (1 - ease))
    drawFirewood(context)
    context.restore()
  }

  drawWoodChips(context, -0.22, -0.44, p, 15, 'rgba(179, 137, 82, 0.6)')
  drawWoodChips(context, 0.28, -0.4, p, 19, 'rgba(199, 159, 102, 0.52)')
}

function drawFirewoodToBowl(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  const firewoodAlpha = 1 - smoothstep(0.18, 0.44, p)
  const setupAlpha = smoothstep(0.06, 0.28, p) * (1 - smoothstep(0.74, 0.92, p))
  const fire = smoothstep(0.08, 0.3, p) * (1 - smoothstep(0.66, 0.9, p))
  const bowlAlpha = smoothstep(0.58, 0.86, p)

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
    context.translate(0, 0.045 * (1 - firewoodAlpha))
    drawFirewood(context)
    context.restore()
  }
  if (bowlAlpha > 0.002) {
    const rise = settle(smoothstep(0.58, 0.9, p))
    context.save()
    context.globalAlpha *= bowlAlpha
    context.translate(0, 0.04 * (1 - rise))
    context.scale(0.94 + 0.06 * bowlAlpha, 0.94 + 0.06 * bowlAlpha)
    drawRiceBowl(context, elapsed, 1, 1)
    context.restore()
  }
}

function drawBowlToPerson(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  const personAlpha = smoothstep(0.1, 0.56, p)
  if (personAlpha > 0.002) {
    context.save()
    context.globalAlpha *= personAlpha
    context.translate(0, 0.07 * (1 - personAlpha))
    const scale = 0.97 + 0.03 * personAlpha
    context.scale(scale, scale)
    drawPersonFigure(context, elapsed)
    context.restore()
  }

  const rice = 1 - smoothstep(0.24, 0.68, p)
  const steam = 1 - smoothstep(0.08, 0.44, p)
  drawRiceBowl(context, elapsed, rice, steam)

  const stickAlpha = smoothstep(0.22, 0.34, p) * (1 - smoothstep(0.7, 0.82, p))
  if (stickAlpha > 0.002) {
    const lift = Math.sin(clamp((p - 0.25) / 0.42, 0, 1) * Math.PI)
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

function drawPersonToEarth(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  // 土先从身前长起来，盖住下半身；人与土同在一处停一会儿，再慢慢沉下去、隐去。
  const settleStep = smoothstep(0.2, 0.6, p)
  const sink = smoothstep(0.56, 0.86, p)
  const personAlpha = 1 - sink
  if (personAlpha > 0.002) {
    context.save()
    context.globalAlpha *= personAlpha
    context.translate(0, 0.09 * settleStep + 0.07 * sink)
    const scale = 1 - 0.025 * settleStep - 0.05 * sink
    context.scale(scale, scale)
    drawPersonWithBowl(context, elapsed)
    context.restore()
  }

  drawFloatingLeaves(context, p, 17, 10, -1.06, 0.72)

  const soilAlpha = smoothstep(0.24, 0.6, p)
  if (soilAlpha > 0.002) {
    context.save()
    context.globalAlpha *= soilAlpha
    context.translate(0, 0.06 * (1 - soilAlpha))
    drawEarthMound(context, elapsed)
    context.restore()
  }
}

function drawEarthToSprout(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  drawEarthMound(context, elapsed)
  const growth = 0.05 + 0.95 * smoothstep(0.06, 0.9, p)
  drawSapling(context, elapsed, growth, -0.235)
}

function drawSproutToTree(
  context: CanvasRenderingContext2D,
  elapsed: number,
  p: number,
) {
  // 芽长高，土丘沉回平地，最后显出一棵大树，好接回开头的那棵。
  const collapse = smoothstep(0.18, 0.72, p)
  const moundAlpha = 1 - smoothstep(0.34, 0.82, p)
  if (moundAlpha > 0.002) {
    context.save()
    context.globalAlpha *= moundAlpha
    context.translate(0, 0.02 * collapse)
    context.scale(1 - 0.2 * collapse, 1 - 0.78 * collapse)
    drawEarthMound(context, elapsed)
    context.restore()
  }

  const saplingAlpha = 1 - smoothstep(0.36, 0.6, p)
  if (saplingAlpha > 0.002) {
    const growth = lerp(0.99, 1.34, smoothstep(0.06, 0.56, p))
    const baseY = lerp(-0.235, -0.02, collapse)
    context.save()
    context.globalAlpha *= saplingAlpha
    drawSapling(context, elapsed, growth, baseY)
    context.restore()
  }

  const treeAlpha = smoothstep(0.44, 0.84, p)
  if (treeAlpha > 0.002) {
    const grow = settle(smoothstep(0.44, 0.96, p))
    context.save()
    context.globalAlpha *= treeAlpha
    context.translate(0, 0.035 * (1 - treeAlpha))
    context.scale(0.88 + 0.12 * grow, 0.88 + 0.12 * grow)
    drawMatureTree(context, elapsed)
    context.restore()
  }
}

/* --------------------------------------------------------------------------
   相线回笔、续笔；名印钤盖、抬起
   -------------------------------------------------------------------------- */

function contourAt(index: number) {
  return STATE_CONTOURS[index]
}

function lerpContour(
  from: { x: number; y: number; rx: number; ry: number },
  to: { x: number; y: number; rx: number; ry: number },
  t: number,
) {
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    rx: lerp(from.rx, to.rx, t),
    ry: lerp(from.ry, to.ry, t),
  }
}

function drawMarks(
  context: CanvasRenderingContext2D,
  elapsed: number,
  phase: number,
  p: number,
) {
  void elapsed
  // 最末一段「树」还是「树」：相名不动，相线只随着树长大换成大树的轮廓。
  if (phase >= 7) {
    const grow = smoothstep(0.08, 0.9, p)
    drawContour(context, lerpContour(contourAt(7), contourAt(0), grow), 1, 1, 8)
    drawSeal(
      context,
      STATE_NAMES[7],
      STATE_ANCHOR.x,
      STATE_ANCHOR.y,
      0.16,
      1,
      -0.025,
    )
    return
  }

  const oldState = phase
  const newState = phase + 1
  const mark = MARK_WINDOWS[phase]

  // 旧相：相线一边回笔一边淡去，名印抬起
  const oldRetract = smoothstep(mark.outA, mark.outB, p)
  if (oldRetract < 1) {
    drawContour(
      context,
      contourAt(oldState),
      lerp(1, 0.34, oldRetract),
      1 - oldRetract,
      oldState + 1,
    )
  }
  const oldSealAlpha = 1 - oldRetract
  if (oldSealAlpha > 0.004) {
    context.save()
    context.globalAlpha *= oldSealAlpha
    drawSeal(
      context,
      STATE_NAMES[oldState],
      STATE_ANCHOR.x,
      STATE_ANCHOR.y - 0.04 * oldRetract,
      0.16,
      1,
      -0.03 + oldState * 0.004,
    )
    context.restore()
  }

  // 新相：中间态没有相线也没有名印；到后半段，相线续笔、名印钤下。
  // 名印不慢慢泛白，而是一下钤实，再由大到小收住。
  const newContourProgress = smoothstep(mark.inA, mark.inB, p)
  if (newContourProgress > 0.004) {
    drawContour(
      context,
      contourAt(newState),
      newContourProgress,
      smoothstep(mark.inA, mark.inA + 0.16, p),
      newState + 1,
    )
  }
  const newSealAlpha = smoothstep(mark.sealA, mark.sealA + 0.05, p)
  if (newSealAlpha > 0.004) {
    const press =
      1 + 0.3 * (1 - easeOutCubic(smoothstep(mark.sealA, mark.sealA + 0.16, p)))
    context.save()
    context.translate(STATE_ANCHOR.x, STATE_ANCHOR.y)
    context.scale(press, press)
    context.globalAlpha *= newSealAlpha
    drawSeal(
      context,
      STATE_NAMES[newState],
      0,
      0,
      0.16,
      1,
      -0.02 - newState * 0.004,
    )
    context.restore()
  }
}

/* --------------------------------------------------------------------------
   一帧
   -------------------------------------------------------------------------- */

function cameraZoomAt(
  elapsed: number,
  t: number,
  phase: number,
  p: number,
) {
  let zoom = 1 + 0.008 * Math.sin((t / V2_CYCLE) * TAU * 2)
  if (phase === 0) zoom += 0.03 * window(p, 0.08, 0.3, 0.54, 0.8)
  else if (phase === 1) zoom += 0.018 * window(p, 0.5, 0.7, 0.82, 0.96)
  else if (phase === 2) zoom += 0.02 * window(p, 0.1, 0.3, 0.5, 0.78)
  else if (phase === 3) zoom += 0.028 * window(p, 0.14, 0.38, 0.68, 0.94)
  else if (phase === 4) zoom += 0.022 * window(p, 0.14, 0.34, 0.72, 0.94)
  else if (phase === 5) zoom += 0.016 * window(p, 0.1, 0.32, 0.74, 0.96)
  else if (phase === 6) zoom -= 0.016 * window(p, 0.2, 0.5, 0.8, 0.98)
  else zoom -= 0.03 * window(p, 0.12, 0.42, 0.6, 0.94)
  void elapsed
  return zoom
}

export function drawV2Segment(
  context: CanvasRenderingContext2D,
  elapsed: number,
  phase: number,
  p: number,
) {
  switch (phase) {
    case 0:
      drawTreeToTimber(context, elapsed, p)
      break
    case 1:
      drawTimberToTable(context, elapsed, p)
      break
    case 2:
      drawTableToFirewood(context, elapsed, p)
      break
    case 3:
      drawFirewoodToBowl(context, elapsed, p)
      break
    case 4:
      drawBowlToPerson(context, elapsed, p)
      break
    case 5:
      drawPersonToEarth(context, elapsed, p)
      break
    case 6:
      drawEarthToSprout(context, elapsed, p)
      break
    default:
      drawSproutToTree(context, elapsed, p)
  }
}

export function drawV2Scene(
  context: CanvasRenderingContext2D,
  layout: V2Layout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)

  const t = wrapV2(elapsed)
  const phase = v2PhaseAt(t)
  const p = v2PhaseProgress(t, phase)

  drawPaper(context, layout, elapsed, t)
  drawGroundStrokes(context, layout, elapsed)

  // 灶火时，先在地上铺一层暖光
  if (phase === 3) {
    const fire = smoothstep(0.08, 0.3, p) * (1 - smoothstep(0.66, 0.9, p))
    if (fire > 0.002) {
      const gx = layout.cx
      const gy = layout.groundY - layout.scale * 0.36
      const glow = context.createRadialGradient(
        gx,
        gy,
        0,
        gx,
        gy,
        layout.scale * 1.65,
      )
      glow.addColorStop(0, `rgba(255, 176, 92, ${(0.22 * fire).toFixed(3)})`)
      glow.addColorStop(0.5, `rgba(255, 186, 110, ${(0.08 * fire).toFixed(3)})`)
      glow.addColorStop(1, 'rgba(255, 186, 110, 0)')
      context.fillStyle = glow
      context.fillRect(0, 0, layout.width, layout.height)
    }
  }

  const zoom = cameraZoomAt(elapsed, t, phase, p)
  const s = layout.scale * zoom
  context.save()
  context.translate(layout.cx, layout.groundY)
  context.scale(s, s)
  drawV2Segment(context, elapsed, phase, p)
  drawMarks(context, elapsed, phase, p)
  context.restore()
}
