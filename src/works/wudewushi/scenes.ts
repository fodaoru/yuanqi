export interface WudeLayout {
  width: number
  height: number
  dpr: number
  wide: boolean
  centerX: number
  centerY: number
  radius: number
}

/** 藏 → 夜半 → 天下 → 游 */
export const PHASE_STARTS = [0, 6500, 15000, 23000] as const

export function phaseAt(elapsed: number) {
  if (elapsed < PHASE_STARTS[1]) return 0
  if (elapsed < PHASE_STARTS[2]) return 1
  if (elapsed < PHASE_STARTS[3]) return 2
  return 3
}

const TAU = Math.PI * 2
const SERIF =
  '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "STSong", "SimSun", serif'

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

function makePath(points: readonly (readonly [number, number])[]) {
  const path = new Path2D()
  points.forEach(([x, y], index) => {
    if (index === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  })
  path.closePath()
  return path
}

export function computeWudeLayout(
  width: number,
  height: number,
  dpr: number,
): WudeLayout {
  const wide = width >= 900

  if (wide) {
    const contentWidth = Math.min(width, 1280)
    const contentLeft = (width - contentWidth) / 2
    return {
      width,
      height,
      dpr,
      wide,
      centerX: contentLeft + contentWidth * 0.61,
      centerY: height * 0.47,
      radius: Math.min(width * 0.115, height * 0.225),
    }
  }

  return {
    width,
    height,
    dpr,
    wide,
    centerX: width / 2,
    centerY: height * 0.55,
    radius: Math.min(width * 0.2, height * 0.19),
  }
}

/* --------------------------------------------------------------------------
   夜空、星、月
   -------------------------------------------------------------------------- */

function drawNightSky(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  const { width, height } = layout
  const sky = context.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#061119')
  sky.addColorStop(0.42, '#0c1e28')
  sky.addColorStop(0.78, '#112832')
  sky.addColorStop(1, '#0a1a22')
  context.fillStyle = sky
  context.fillRect(0, 0, width, height)

  context.save()
  for (let index = 0; index < 96; index += 1) {
    const x = seeded(index + 1, 7) * width
    const y = seeded(index + 2, 13) * height * 0.7
    const radius = 0.45 + seeded(index + 7, 19) * 1.15
    const twinkle =
      0.7 + 0.3 * Math.sin(elapsed * 0.0007 + index * 1.31)
    const alpha =
      (0.16 + seeded(index + 3, 29) * 0.5) * twinkle
    context.fillStyle = `rgba(225, 228, 212, ${alpha.toFixed(3)})`
    context.beginPath()
    context.arc(x, y, radius, 0, TAU)
    context.fill()
  }

  for (let index = 0; index < 5; index += 1) {
    const x = seeded(index + 41, 5) * width
    const y = seeded(index + 43, 11) * height * 0.58
    const twinkle =
      0.55 + 0.45 * Math.sin(elapsed * 0.0008 + index * 2.1)
    context.strokeStyle = `rgba(235, 233, 212, ${(0.32 * twinkle).toFixed(3)})`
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
  const y = height * 0.2
  const r = Math.max(20, Math.min(width, height) * 0.052)
  const glow = context.createRadialGradient(x, y, r * 0.2, x, y, r * 5.2)
  glow.addColorStop(0, 'rgba(243, 222, 174, 0.22)')
  glow.addColorStop(0.32, 'rgba(213, 190, 143, 0.1)')
  glow.addColorStop(1, 'rgba(213, 190, 143, 0)')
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
  moon.addColorStop(0, '#f2e3bd')
  moon.addColorStop(0.65, '#d9c093')
  moon.addColorStop(1, '#b3956e')
  context.fillStyle = moon
  context.fill()
  context.strokeStyle = 'rgba(236, 218, 177, 0.35)'
  context.lineWidth = 1
  context.stroke()

  // 两三片很淡的云，让月有远近
  context.strokeStyle = 'rgba(166, 188, 187, 0.16)'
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

  // 很轻的闪烁
  const twinkle = 0.65 + 0.2 * Math.sin(elapsed * 0.0004)
  context.fillStyle = `rgba(255, 242, 205, ${(0.2 * twinkle).toFixed(3)})`
  context.beginPath()
  context.arc(x, y, r * 1.035, 0, TAU)
  context.fill()
}

/* --------------------------------------------------------------------------
   两个圆窗里的小世界：舟在壑、山在泽
   -------------------------------------------------------------------------- */

function drawLocalStars(
  context: CanvasRenderingContext2D,
  elapsed: number,
  seed: number,
) {
  context.save()
  for (let index = 0; index < 9; index += 1) {
    const x = -0.92 + seeded(index + seed, 3) * 1.7
    const y = -0.94 + seeded(index + seed + 1, 8) * 0.9
    const alpha =
      (0.15 + seeded(index + seed + 2, 5) * 0.45) *
      (0.65 + 0.35 * Math.sin(elapsed * 0.0008 + index))
    context.fillStyle = `rgba(218, 228, 219, ${alpha.toFixed(3)})`
    context.beginPath()
    context.arc(x, y, 0.007 + seeded(index + seed + 3, 4) * 0.007, 0, TAU)
    context.fill()
  }
  context.restore()
}

function drawReeds(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  context.save()
  context.strokeStyle = 'rgba(4, 13, 18, 0.9)'
  context.lineWidth = 0.016
  context.lineCap = 'round'
  for (const side of [-1, 1]) {
    for (let index = 0; index < 6; index += 1) {
      const baseX = side * (0.78 + index * 0.038)
      const height = 0.23 + seeded(index + 5, side + 3) * 0.14
      const bend = Math.sin(elapsed * 0.0007 + index + side) * 0.04
      context.beginPath()
      context.moveTo(baseX, 1.08)
      context.quadraticCurveTo(
        baseX + bend * 0.5,
        1.08 - height * 0.5,
        baseX + bend + side * 0.03,
        1.08 - height,
      )
      context.stroke()
    }
  }
  context.restore()
}

function drawRavineScene(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  const sky = context.createLinearGradient(0, -1, 0, 0.5)
  sky.addColorStop(0, '#07131b')
  sky.addColorStop(0.55, '#102733')
  sky.addColorStop(1, '#26444e')
  context.fillStyle = sky
  context.fillRect(-1.1, -1.1, 2.2, 2.2)
  drawLocalStars(context, elapsed, 5)

  // 远处的一重山影
  context.fillStyle = 'rgba(18, 46, 58, 0.8)'
  context.beginPath()
  context.moveTo(-1.1, 0.52)
  context.lineTo(-0.7, 0.3)
  context.lineTo(-0.5, 0.38)
  context.lineTo(-0.2, 0.22)
  context.lineTo(0.06, 0.38)
  context.lineTo(0.3, 0.3)
  context.lineTo(0.6, 0.44)
  context.lineTo(0.9, 0.28)
  context.lineTo(1.1, 0.42)
  context.lineTo(1.1, 1.1)
  context.lineTo(-1.1, 1.1)
  context.closePath()
  context.fill()

  // 一线河水，从远处的壑口一直流到脚下
  const river = new Path2D()
  river.moveTo(0.02, 0.02)
  river.bezierCurveTo(0.08, 0.24, -0.06, 0.38, -0.14, 0.56)
  river.bezierCurveTo(-0.22, 0.77, -0.34, 0.94, -0.46, 1.1)
  river.lineTo(0.5, 1.1)
  river.bezierCurveTo(0.34, 0.89, 0.25, 0.7, 0.19, 0.54)
  river.bezierCurveTo(0.14, 0.38, 0.11, 0.23, 0.05, 0.02)
  river.closePath()
  const water = context.createLinearGradient(0, 0.06, 0, 1)
  water.addColorStop(0, '#345662')
  water.addColorStop(0.35, '#294b58')
  water.addColorStop(1, '#0e2732')
  context.fillStyle = water
  context.fill(river)

  // 两边黑黢黢的崖壁
  const left = new Path2D()
  left.moveTo(-1.08, -0.14)
  left.lineTo(-0.8, -0.4)
  left.lineTo(-0.63, -0.24)
  left.lineTo(-0.48, 0.0)
  left.lineTo(-0.37, 0.29)
  left.lineTo(-0.29, 0.5)
  left.lineTo(-0.35, 0.72)
  left.lineTo(-0.47, 1.09)
  left.lineTo(-1.08, 1.1)
  left.closePath()
  const right = new Path2D()
  right.moveTo(1.08, -0.11)
  right.lineTo(0.82, -0.35)
  right.lineTo(0.66, -0.2)
  right.lineTo(0.54, 0.05)
  right.lineTo(0.43, 0.32)
  right.lineTo(0.35, 0.51)
  right.lineTo(0.42, 0.75)
  right.lineTo(0.51, 1.1)
  right.lineTo(1.08, 1.1)
  right.closePath()
  const cliff = context.createLinearGradient(0, -0.35, 0, 0.9)
  cliff.addColorStop(0, '#122b36')
  cliff.addColorStop(1, '#06131a')
  context.fillStyle = cliff
  context.fill(left)
  context.fill(right)
  context.strokeStyle = 'rgba(130, 160, 155, 0.28)'
  context.lineWidth = 0.018
  context.stroke(left)
  context.stroke(right)

  // 崖上的几道石纹
  context.save()
  context.strokeStyle = 'rgba(115, 149, 150, 0.16)'
  context.lineWidth = 0.01
  for (let index = 0; index < 4; index += 1) {
    context.beginPath()
    context.moveTo(-0.83 + index * 0.055, 0.05 + index * 0.1)
    context.quadraticCurveTo(-0.75 + index * 0.06, 0.27, -0.68 + index * 0.06, 0.44)
    context.stroke()
    context.beginPath()
    context.moveTo(0.72 + index * 0.04, 0.06 + index * 0.09)
    context.quadraticCurveTo(0.65 + index * 0.04, 0.27, 0.6 + index * 0.05, 0.46)
    context.stroke()
  }
  context.restore()

  // 水面的细光
  context.save()
  context.clip(river)
  context.lineCap = 'round'
  for (let index = 0; index < 7; index += 1) {
    const y = 0.2 + index * 0.115
    const drift = Math.sin(elapsed * 0.001 + index * 1.2) * 0.025
    context.strokeStyle = `rgba(186, 214, 207, ${(0.24 - index * 0.022).toFixed(3)})`
    context.lineWidth = 0.012
    context.beginPath()
    context.moveTo(-0.16 + drift, y)
    context.quadraticCurveTo(0.02, y - 0.018, 0.18 - drift, y + 0.01)
    context.stroke()
  }
  context.restore()

  // 舟：有乌篷，有一点灯
  context.save()
  context.translate(0.01, 0.53 + Math.sin(elapsed * 0.0011) * 0.008)
  const lamp = context.createRadialGradient(0.22, 0, 0, 0.22, 0, 0.2)
  lamp.addColorStop(0, 'rgba(245, 205, 128, 0.32)')
  lamp.addColorStop(1, 'rgba(245, 205, 128, 0)')
  context.fillStyle = lamp
  context.fillRect(-0.1, -0.3, 0.6, 0.5)

  context.beginPath()
  context.moveTo(-0.22, 0.05)
  context.quadraticCurveTo(0.0, 0.115, 0.27, 0.015)
  context.quadraticCurveTo(0.13, 0.062, -0.05, 0.052)
  context.quadraticCurveTo(-0.15, 0.047, -0.22, 0.05)
  context.closePath()
  context.fillStyle = '#061116'
  context.fill()
  context.strokeStyle = 'rgba(214, 180, 116, 0.55)'
  context.lineWidth = 0.012
  context.stroke()

  context.beginPath()
  context.moveTo(-0.13, 0.018)
  context.quadraticCurveTo(-0.1, -0.12, 0.0, -0.14)
  context.quadraticCurveTo(0.13, -0.12, 0.16, 0.02)
  context.closePath()
  context.fillStyle = '#0b1b23'
  context.fill()
  context.strokeStyle = 'rgba(145, 173, 168, 0.35)'
  context.lineWidth = 0.011
  context.stroke()
  for (let index = 0; index < 3; index += 1) {
    context.beginPath()
    context.moveTo(-0.08 + index * 0.075, -0.02)
    context.quadraticCurveTo(-0.04 + index * 0.065, -0.095, 0.02 + index * 0.06, -0.035)
    context.stroke()
  }
  context.beginPath()
  context.arc(0.21, -0.028, 0.019, 0, TAU)
  context.fillStyle = 'rgba(246, 208, 129, 0.95)'
  context.fill()
  context.strokeStyle = 'rgba(247, 215, 140, 0.65)'
  context.lineWidth = 0.012
  context.beginPath()
  context.moveTo(-0.03, 0.062)
  context.lineTo(-0.01, 0.115)
  context.moveTo(0.1, 0.057)
  context.lineTo(0.08, 0.095)
  context.stroke()
  context.restore()

  // 一点近处的雾气，把远处压下去
  const mist = context.createLinearGradient(0, -0.15, 0, 0.25)
  mist.addColorStop(0, 'rgba(150, 181, 180, 0)')
  mist.addColorStop(0.5, 'rgba(150, 181, 180, 0.08)')
  mist.addColorStop(1, 'rgba(150, 181, 180, 0)')
  context.fillStyle = mist
  context.fillRect(-1.1, -0.15, 2.2, 0.4)

  drawReeds(context, elapsed)
}

function drawMarshScene(
  context: CanvasRenderingContext2D,
  elapsed: number,
) {
  const sky = context.createLinearGradient(0, -1, 0, 0.35)
  sky.addColorStop(0, '#07131b')
  sky.addColorStop(0.62, '#122a35')
  sky.addColorStop(1, '#26434d')
  context.fillStyle = sky
  context.fillRect(-1.1, -1.1, 2.2, 2.2)
  drawLocalStars(context, elapsed, 42)

  // 月
  const moonX = 0.42
  const moonY = -0.55
  const glow = context.createRadialGradient(moonX, moonY, 0, moonX, moonY, 0.42)
  glow.addColorStop(0, 'rgba(244, 222, 169, 0.25)')
  glow.addColorStop(1, 'rgba(244, 222, 169, 0)')
  context.fillStyle = glow
  context.fillRect(-1, -1, 2, 2)
  context.beginPath()
  context.arc(moonX, moonY, 0.105, 0, TAU)
  context.fillStyle = '#e4ce9c'
  context.fill()

  const h0 = 0.27
  // 远山
  context.fillStyle = 'rgba(19, 46, 57, 0.75)'
  context.beginPath()
  context.moveTo(-1.1, h0)
  context.lineTo(-0.72, h0 - 0.085)
  context.lineTo(-0.45, h0 - 0.045)
  context.lineTo(-0.2, h0 - 0.105)
  context.lineTo(0.0, h0 - 0.07)
  context.lineTo(0.24, h0 - 0.12)
  context.lineTo(0.5, h0 - 0.065)
  context.lineTo(0.74, h0 - 0.1)
  context.lineTo(1.08, h0 - 0.05)
  context.lineTo(1.1, h0)
  context.closePath()
  context.fill()

  // 泽中的山
  const mountain = new Path2D()
  mountain.moveTo(-0.66, h0)
  mountain.lineTo(-0.4, h0 - 0.1)
  mountain.lineTo(-0.22, h0 - 0.26)
  mountain.lineTo(-0.11, h0 - 0.4)
  mountain.lineTo(-0.045, h0 - 0.43)
  mountain.lineTo(0.015, h0 - 0.57)
  mountain.lineTo(0.055, h0 - 0.66)
  mountain.lineTo(0.105, h0 - 0.5)
  mountain.lineTo(0.175, h0 - 0.44)
  mountain.lineTo(0.32, h0 - 0.25)
  mountain.lineTo(0.52, h0 - 0.12)
  mountain.lineTo(0.67, h0)
  mountain.closePath()
  const stone = context.createLinearGradient(0, h0 - 0.66, 0, h0)
  stone.addColorStop(0, '#17323c')
  stone.addColorStop(0.45, '#0f252f')
  stone.addColorStop(1, '#081720')
  context.fillStyle = stone
  context.fill(mountain)
  context.strokeStyle = 'rgba(142, 171, 164, 0.28)'
  context.lineWidth = 0.016
  context.stroke(mountain)

  // 山肩上的一小道月照
  context.save()
  context.strokeStyle = 'rgba(218, 203, 163, 0.28)'
  context.lineWidth = 0.018
  context.beginPath()
  context.moveTo(0.06, h0 - 0.645)
  context.lineTo(0.108, h0 - 0.5)
  context.lineTo(0.18, h0 - 0.44)
  context.stroke()
  context.restore()

  // 泽面
  const water = context.createLinearGradient(0, h0, 0, 1.1)
  water.addColorStop(0, 'rgba(39, 76, 86, 0.72)')
  water.addColorStop(0.5, 'rgba(20, 53, 64, 0.82)')
  water.addColorStop(1, 'rgba(8, 29, 39, 0.92)')
  context.fillStyle = water
  context.fillRect(-1.1, h0, 2.2, 0.83)

  // 倒影在更深的水色里
  context.save()
  context.beginPath()
  context.rect(-1.1, h0, 2.2, 1.1)
  context.clip()
  context.translate(0, h0 * 2)
  context.scale(1, -1)
  context.globalAlpha = 0.2
  context.fillStyle = '#1f4450'
  context.fill(mountain)
  context.restore()

  context.save()
  context.lineCap = 'round'
  for (let index = 0; index < 6; index += 1) {
    const y = h0 + 0.11 + index * 0.115
    const drift = Math.sin(elapsed * 0.0011 + index * 0.8) * 0.035
    context.strokeStyle = `rgba(179, 210, 204, ${(0.23 - index * 0.02).toFixed(3)})`
    context.lineWidth = 0.012
    context.beginPath()
    context.moveTo(-0.64 + drift, y)
    context.quadraticCurveTo(-0.1, y - 0.018, 0.55 - drift, y + 0.009)
    context.stroke()
  }
  for (let index = 0; index < 3; index += 1) {
    const y = h0 + 0.17 + index * 0.12
    context.strokeStyle = `rgba(227, 212, 170, ${(0.19 - index * 0.04).toFixed(3)})`
    context.lineWidth = 0.018
    context.beginPath()
    context.ellipse(moonX, y, 0.12 + index * 0.02, 0.012, 0, 0, TAU)
    context.stroke()
  }
  context.restore()

  drawReeds(context, elapsed)
}

function drawVignette(
  context: CanvasRenderingContext2D,
  kind: 0 | 1,
  radius: number,
  elapsed: number,
) {
  // 圆窗周围的一圈微光
  const halo = context.createRadialGradient(
    0,
    0,
    radius * 0.6,
    0,
    0,
    radius * 1.3,
  )
  halo.addColorStop(0, 'rgba(190, 170, 122, 0.1)')
  halo.addColorStop(1, 'rgba(190, 170, 122, 0)')
  context.fillStyle = halo
  context.fillRect(-radius * 1.4, -radius * 1.4, radius * 2.8, radius * 2.8)

  context.save()
  context.beginPath()
  context.arc(0, 0, radius, 0, TAU)
  context.clip()
  context.scale(radius, radius)
  if (kind === 0) drawRavineScene(context, elapsed)
  else drawMarshScene(context, elapsed)

  // 镜头边缘暗一点
  const shade = context.createRadialGradient(0, 0, 0.58, 0, 0, 1)
  shade.addColorStop(0, 'rgba(3, 9, 13, 0)')
  shade.addColorStop(1, 'rgba(3, 9, 13, 0.62)')
  context.fillStyle = shade
  context.fillRect(-1.1, -1.1, 2.2, 2.2)
  context.restore()

  context.save()
  context.beginPath()
  context.arc(0, 0, radius, 0, TAU)
  context.strokeStyle = 'rgba(208, 180, 122, 0.72)'
  context.lineWidth = Math.max(1.2, radius * 0.009)
  context.stroke()
  context.beginPath()
  context.arc(0, 0, radius * 0.955, 0, TAU)
  context.strokeStyle = 'rgba(213, 189, 137, 0.17)'
  context.lineWidth = 1
  context.stroke()
  context.restore()
}

function drawVignetteStage(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  const { width, height, centerX, centerY, radius } = layout
  const appear = 1
  const u = Math.max(0, elapsed - PHASE_STARTS[1])
  const lift = smoothstep(700, 4200, u)
  const carry = smoothstep(3700, 7500, u)
  const separation = radius * 2.18

  for (let index = 0; index < 2; index += 1) {
    const side = index === 0 ? -1 : 1
    const baseX = centerX + side * (separation / 2)
    const bob = Math.sin(elapsed * 0.00065 + index * 1.7) * radius * 0.012
    const x =
      baseX +
      width * 0.035 * carry +
      side * radius * 0.05 * lift
    const y =
      centerY +
      bob -
      radius * 1.05 * lift -
      height * 0.035 * carry
    const rotation =
      side *
      (0.012 * Math.sin(elapsed * 0.0004 + index * 2) +
        0.11 * lift +
        0.24 * carry)
    const scale = 1 - 0.03 * lift - 0.07 * carry
    const alpha = appear * (1 - 0.4 * carry)
    if (alpha < 0.002) continue

    context.save()
    context.globalAlpha = alpha
    context.translate(x, y)
    context.rotate(rotation)
    context.scale(scale, scale)
    drawVignette(context, index as 0 | 1, radius, elapsed)
    context.restore()
  }

  // 圆窗下的两行小字；升起时先退场
  const labelAlpha = appear * (1 - smoothstep(0, 0.45, lift))
  if (labelAlpha > 0.002) {
    const labelSize = clamp(radius * 0.085, 11, 15)
    context.save()
    context.globalAlpha = labelAlpha
    context.font = `500 ${labelSize}px ${SERIF}`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillStyle = 'rgba(220, 197, 148, 0.88)'
    context.fillText(
      '藏舟于壑',
      centerX - separation / 2,
      centerY + radius + labelSize * 1.35,
    )
    context.fillText(
      '藏山于泽',
      centerX + separation / 2,
      centerY + radius + labelSize * 1.35,
    )
    context.restore()
  }

  if (u > 0) drawNightWave(context, layout, u, lift)
}

function swellTop(
  x: number,
  crestX: number,
  crestY: number,
  baseY: number,
  spread: number,
  phase: number,
  height: number,
) {
  const z = (x - crestX) / spread
  const bell = Math.exp(-z * z)
  return (
    baseY -
    (baseY - crestY) * bell +
    Math.sin(x * 0.007 + phase) * height * 0.012 * bell
  )
}

function strokeWaveEdge(
  context: CanvasRenderingContext2D,
  width: number,
  crestX: number,
  crestY: number,
  baseY: number,
  spread: number,
  phase: number,
  height: number,
  color: string,
  lineWidth: number,
) {
  context.beginPath()
  for (let x = -width * 0.1; x <= width * 1.1; x += 28) {
    const y = swellTop(x, crestX, crestY, baseY, spread, phase, height)
    if (x === -width * 0.1) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.strokeStyle = color
  context.lineWidth = lineWidth
  context.stroke()
}

function drawNightWave(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  u: number,
  lift: number,
) {
  const { width, height, centerX, centerY, radius } = layout
  const rise = smoothstep(400, 5000, u)
  if (rise < 0.001) return

  const baseY = height * 0.965
  const targetCrest = centerY - radius * 0.05
  const crestY = lerp(baseY, targetCrest - radius * 0.13, rise)
  const phase = u * 0.00065

  const backCrestX = centerX + width * 0.035 * Math.sin(u * 0.0004 + 0.6)
  const backCrestY = lerp(baseY, crestY + radius * 0.35, rise)
  const backSpread = width * 0.3
  context.save()
  const backGradient = context.createLinearGradient(0, crestY, 0, height)
  backGradient.addColorStop(0, 'rgba(26, 56, 69, 0.95)')
  backGradient.addColorStop(1, 'rgba(6, 17, 24, 0.98)')
  context.fillStyle = backGradient
  context.beginPath()
  context.moveTo(-width * 0.1, height * 1.08)
  context.lineTo(-width * 0.1, baseY)
  for (let x = -width * 0.1; x <= width * 1.1; x += 28) {
    context.lineTo(
      x,
      swellTop(
        x,
        backCrestX,
        backCrestY,
        baseY,
        backSpread,
        phase + 0.7,
        height,
      ),
    )
  }
  context.lineTo(width * 1.1, height * 1.08)
  context.closePath()
  context.fill()
  context.restore()

  const crestX = centerX + width * 0.02 * Math.sin(u * 0.0006)
  const frontSpread = width * 0.24
  const frontGradient = context.createLinearGradient(0, crestY, 0, height)
  frontGradient.addColorStop(0, 'rgba(13, 34, 46, 0.97)')
  frontGradient.addColorStop(1, 'rgba(3, 11, 17, 0.99)')
  context.fillStyle = frontGradient
  context.beginPath()
  context.moveTo(-width * 0.1, height * 1.08)
  context.lineTo(-width * 0.1, baseY)
  for (let x = -width * 0.1; x <= width * 1.1; x += 24) {
    context.lineTo(
      x,
      swellTop(x, crestX, crestY, baseY, frontSpread, phase, height),
    )
  }
  context.lineTo(width * 1.1, height * 1.08)
  context.closePath()
  context.fill()

  context.save()
  context.lineCap = 'round'
  strokeWaveEdge(
    context,
    width,
    crestX,
    crestY,
    baseY,
    frontSpread,
    phase,
    height,
    'rgba(157, 190, 188, 0.42)',
    1.4,
  )
  strokeWaveEdge(
    context,
    width,
    crestX,
    crestY + height * 0.018,
    baseY,
    frontSpread,
    phase + 0.4,
    height,
    'rgba(207, 190, 147, 0.14)',
    1,
  )

  // 浪尖的飞沫
  for (let index = 0; index < 24; index += 1) {
    const spread = (seeded(index + 51, 27) - 0.5) * width * 0.38
    const x = crestX + spread
    const waveTop = swellTop(
      x,
      crestX,
      crestY,
      baseY,
      frontSpread,
      phase,
      height,
    )
    const drift = seeded(index + 55, 21) * height * 0.055 * rise
    const radiusDot =
      (0.6 + seeded(index + 61, 15) * 1.4) * (0.6 + lift * 0.4)
    const alpha =
      (0.15 + seeded(index + 67, 9) * 0.35) *
      rise *
      (1 - smoothstep(0.85, 1, rise))
    context.fillStyle = `rgba(202, 223, 215, ${alpha.toFixed(3)})`
    context.beginPath()
    context.arc(
      x + Math.sin(u * 0.001 + index) * 7,
      waveTop - drift,
      radiusDot,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   天下：一整个夜晚，没有边框
   -------------------------------------------------------------------------- */

function drawPine(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color = 'rgba(5, 16, 21, 0.9)',
) {
  context.save()
  context.fillStyle = color
  context.strokeStyle = color
  context.lineWidth = Math.max(1, size * 0.04)
  context.beginPath()
  context.moveTo(x - size * 0.26, y + size * 0.7)
  context.lineTo(x, y - size)
  context.lineTo(x + size * 0.3, y + size * 0.7)
  context.closePath()
  context.fill()
  for (let index = 0; index < 3; index += 1) {
    const yy = y - size * 0.55 + index * size * 0.31
    const ww = size * (0.26 + index * 0.13)
    context.beginPath()
    context.moveTo(x - ww, yy + size * 0.34)
    context.lineTo(x, yy - size * 0.06)
    context.lineTo(x + ww, yy + size * 0.34)
    context.closePath()
    context.fill()
  }
  context.restore()
}

function drawSkiff(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  elapsed: number,
  roam: boolean,
) {
  const bob = Math.sin(elapsed * 0.0012) * size * 0.012
  context.save()
  context.translate(x, y + bob)

  // 船后的水痕
  context.strokeStyle = 'rgba(173, 201, 196, 0.24)'
  context.lineWidth = Math.max(1, size * 0.014)
  context.lineCap = 'round'
  for (let index = 0; index < 3; index += 1) {
    context.beginPath()
    context.moveTo(-size * (0.58 + index * 0.14), size * (0.17 + index * 0.045))
    context.quadraticCurveTo(
      -size * (1.15 + index * 0.15),
      size * (0.17 + index * 0.05),
      -size * (1.5 + index * 0.16),
      size * (0.22 + index * 0.045),
    )
    context.stroke()
  }

  // 船身
  context.beginPath()
  context.moveTo(-size * 0.62, 0)
  context.quadraticCurveTo(-size * 0.26, size * 0.2, size * 0.06, size * 0.18)
  context.quadraticCurveTo(size * 0.36, size * 0.17, size * 0.64, -size * 0.015)
  context.quadraticCurveTo(size * 0.25, size * 0.065, -size * 0.06, size * 0.06)
  context.quadraticCurveTo(-size * 0.34, size * 0.05, -size * 0.62, 0)
  context.closePath()
  context.fillStyle = '#050f14'
  context.fill()
  context.strokeStyle = 'rgba(208, 180, 124, 0.55)'
  context.lineWidth = Math.max(1, size * 0.017)
  context.stroke()

  // 舟上小小的「游」者：一个背影，斗笠，一根篙
  context.save()
  context.translate(size * 0.02, -size * 0.09)
  context.fillStyle = '#071318'
  context.strokeStyle = 'rgba(217, 193, 141, 0.4)'
  context.lineWidth = Math.max(1, size * 0.014)
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(-size * 0.065, size * 0.075)
  context.lineTo(-size * 0.025, -size * 0.095)
  context.lineTo(size * 0.045, -size * 0.1)
  context.lineTo(size * 0.075, size * 0.075)
  context.closePath()
  context.fill()
  context.stroke()
  context.beginPath()
  context.arc(0, -size * 0.135, size * 0.035, 0, TAU)
  context.fill()
  context.beginPath()
  context.moveTo(-size * 0.075, -size * 0.15)
  context.lineTo(0, -size * 0.205)
  context.lineTo(size * 0.08, -size * 0.15)
  context.lineTo(size * 0.08, -size * 0.135)
  context.lineTo(-size * 0.075, -size * 0.135)
  context.closePath()
  context.fill()
  context.stroke()
  context.strokeStyle = '#071318'
  context.lineWidth = Math.max(1, size * 0.026)
  context.beginPath()
  context.moveTo(size * 0.07, -size * 0.12)
  context.lineTo(size * 0.27, size * 0.16)
  context.stroke()
  context.restore()

  // 船头灯
  const lampX = size * 0.45
  const lampY = -size * 0.08
  const lampGlow = context.createRadialGradient(
    lampX,
    lampY,
    0,
    lampX,
    lampY,
    size * 0.38,
  )
  lampGlow.addColorStop(0, 'rgba(244, 203, 126, 0.36)')
  lampGlow.addColorStop(1, 'rgba(244, 203, 126, 0)')
  context.fillStyle = lampGlow
  context.fillRect(-size * 0.16, -size * 0.45, size * 0.95, size * 0.75)
  context.beginPath()
  context.arc(lampX, lampY, Math.max(1.4, size * 0.032), 0, TAU)
  context.fillStyle = 'rgba(247, 214, 142, 0.96)'
  context.fill()

  // 水里的灯影与船影
  context.strokeStyle = 'rgba(213, 190, 143, 0.22)'
  context.lineWidth = Math.max(1, size * 0.015)
  context.beginPath()
  context.moveTo(lampX - size * 0.05, size * 0.24)
  context.lineTo(lampX + size * 0.05, size * 0.24)
  context.stroke()
  context.strokeStyle = 'rgba(136, 171, 172, 0.18)'
  context.beginPath()
  context.moveTo(-size * 0.4, size * 0.26)
  context.quadraticCurveTo(0, size * 0.31, size * 0.4, size * 0.23)
  context.stroke()

  if (roam) {
    // 游时，船头再点一小笔光
    context.strokeStyle = 'rgba(244, 206, 130, 0.18)'
    context.lineWidth = Math.max(1, size * 0.012)
    context.beginPath()
    context.moveTo(size * 0.55, size * 0.13)
    context.quadraticCurveTo(size * 0.78, size * 0.19, size * 1.02, size * 0.11)
    context.stroke()
  }
  context.restore()
}

function drawPanorama(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  const { width: w, height: h } = layout
  const t2 = Math.max(0, elapsed - PHASE_STARTS[2])
  const zoom = lerp(1.13, 1, smoothstep(0, 3400, t2))
  const horizon = h * 0.69

  context.save()
  context.translate(w * 0.55, h * 0.58)
  context.scale(zoom, zoom)
  context.translate(-w * 0.55, -h * 0.58)

  // 天边的远山
  const farA = makePath([
    [-0.08 * w, horizon],
    [0.02 * w, horizon - 0.05 * h],
    [0.08 * w, horizon - 0.074 * h],
    [0.15 * w, horizon - 0.055 * h],
    [0.23 * w, horizon - 0.084 * h],
    [0.3 * w, horizon - 0.06 * h],
    [0.38 * w, horizon - 0.095 * h],
    [0.46 * w, horizon - 0.068 * h],
    [0.55 * w, horizon - 0.09 * h],
    [0.63 * w, horizon - 0.06 * h],
    [0.73 * w, horizon - 0.08 * h],
    [0.81 * w, horizon - 0.052 * h],
    [0.9 * w, horizon - 0.072 * h],
    [1.01 * w, horizon - 0.04 * h],
    [1.1 * w, horizon],
  ])
  context.fillStyle = '#17343e'
  context.globalAlpha = 0.58
  context.fill(farA)
  context.globalAlpha = 1

  const farB = makePath([
    [-0.08 * w, horizon],
    [0.06 * w, horizon - 0.05 * h],
    [0.14 * w, horizon - 0.033 * h],
    [0.24 * w, horizon - 0.068 * h],
    [0.34 * w, horizon - 0.044 * h],
    [0.43 * w, horizon - 0.075 * h],
    [0.53 * w, horizon - 0.045 * h],
    [0.62 * w, horizon - 0.054 * h],
    [0.72 * w, horizon - 0.034 * h],
    [0.83 * w, horizon - 0.06 * h],
    [0.93 * w, horizon - 0.03 * h],
    [1.1 * w, horizon],
  ])
  context.fillStyle = '#102832'
  context.globalAlpha = 0.9
  context.fill(farB)
  context.globalAlpha = 1

  // 左边的壑：两道山崖
  const leftCliff = makePath([
    [-0.06 * w, horizon],
    [0.008 * w, horizon - 0.112 * h],
    [0.05 * w, horizon - 0.16 * h],
    [0.084 * w, horizon - 0.18 * h],
    [0.106 * w, horizon - 0.192 * h],
    [0.132 * w, horizon - 0.213 * h],
    [0.155 * w, horizon - 0.232 * h],
    [0.184 * w, horizon - 0.202 * h],
    [0.214 * w, horizon - 0.158 * h],
    [0.255 * w, horizon - 0.102 * h],
    [0.296 * w, horizon - 0.055 * h],
    [0.332 * w, horizon],
  ])
  const leftInk = context.createLinearGradient(0, horizon - 0.23 * h, 0, horizon)
  leftInk.addColorStop(0, '#132d38')
  leftInk.addColorStop(0.5, '#0d222c')
  leftInk.addColorStop(1, '#07151c')
  context.fillStyle = leftInk
  context.fill(leftCliff)
  context.strokeStyle = 'rgba(144, 173, 165, 0.24)'
  context.lineWidth = 1.1
  context.stroke(leftCliff)

  // 泽中的大山
  const mainMountain = new Path2D()
  mainMountain.moveTo(0.445 * w, horizon)
  mainMountain.lineTo(0.49 * w, horizon - 0.072 * h)
  mainMountain.lineTo(0.52 * w, horizon - 0.128 * h)
  mainMountain.lineTo(0.55 * w, horizon - 0.184 * h)
  mainMountain.lineTo(0.576 * w, horizon - 0.22 * h)
  mainMountain.lineTo(0.6 * w, horizon - 0.27 * h)
  mainMountain.lineTo(0.625 * w, horizon - 0.305 * h)
  mainMountain.lineTo(0.645 * w, horizon - 0.33 * h)
  mainMountain.lineTo(0.659 * w, horizon - 0.295 * h)
  mainMountain.lineTo(0.681 * w, horizon - 0.25 * h)
  mainMountain.lineTo(0.702 * w, horizon - 0.216 * h)
  mainMountain.lineTo(0.722 * w, horizon - 0.222 * h)
  mainMountain.lineTo(0.75 * w, horizon - 0.18 * h)
  mainMountain.lineTo(0.782 * w, horizon - 0.16 * h)
  mainMountain.lineTo(0.82 * w, horizon - 0.114 * h)
  mainMountain.lineTo(0.86 * w, horizon - 0.078 * h)
  mainMountain.lineTo(0.91 * w, horizon - 0.045 * h)
  mainMountain.lineTo(0.97 * w, horizon - 0.026 * h)
  mainMountain.lineTo(1.04 * w, horizon)
  mainMountain.closePath()
  const mountainInk = context.createLinearGradient(
    0,
    horizon - 0.33 * h,
    0.1 * w,
    horizon,
  )
  mountainInk.addColorStop(0, '#16313c')
  mountainInk.addColorStop(0.55, '#0f2630')
  mountainInk.addColorStop(1, '#08171f')
  context.fillStyle = mountainInk
  context.fill(mainMountain)
  context.strokeStyle = 'rgba(155, 183, 174, 0.24)'
  context.lineWidth = 1.1
  context.stroke(mainMountain)

  // 月照到山脊的一线
  context.save()
  context.strokeStyle = 'rgba(222, 202, 157, 0.26)'
  context.lineWidth = 1.5
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(0.645 * w, horizon - 0.33 * h)
  context.lineTo(0.659 * w, horizon - 0.295 * h)
  context.lineTo(0.681 * w, horizon - 0.25 * h)
  context.lineTo(0.702 * w, horizon - 0.216 * h)
  context.stroke()
  context.restore()

  // 崖上几株松，给山一点尺度
  drawPine(context, 0.102 * w, horizon - 0.185 * h, h * 0.028)
  drawPine(context, 0.128 * w, horizon - 0.197 * h, h * 0.022)
  drawPine(context, 0.217 * w, horizon - 0.155 * h, h * 0.025)
  drawPine(context, 0.79 * w, horizon - 0.146 * h, h * 0.019)

  // 水面
  const water = context.createLinearGradient(0, horizon, 0, h)
  water.addColorStop(0, 'rgba(27, 62, 73, 0.96)')
  water.addColorStop(0.38, 'rgba(17, 46, 58, 0.98)')
  water.addColorStop(1, 'rgba(6, 21, 29, 1)')
  context.fillStyle = water
  context.fillRect(-0.1 * w, horizon, 1.2 * w, h - horizon + 0.1 * h)

  // 山影
  context.save()
  context.beginPath()
  context.rect(-0.1 * w, horizon, 1.2 * w, h - horizon + 0.1 * h)
  context.clip()
  context.translate(0, horizon * 2)
  context.scale(1, -1)
  context.globalAlpha = 0.22
  context.fillStyle = '#173f4b'
  context.fill(mainMountain)
  context.fill(leftCliff)
  context.restore()

  // 月在水里的光
  context.save()
  context.globalCompositeOperation = 'screen'
  const moonColumn = context.createLinearGradient(0, horizon, 0, h)
  moonColumn.addColorStop(0, 'rgba(229, 204, 150, 0.13)')
  moonColumn.addColorStop(1, 'rgba(229, 204, 150, 0)')
  context.fillStyle = moonColumn
  context.beginPath()
  context.ellipse(w * 0.8, horizon + 0.105 * h, w * 0.036, 0.115 * h, 0, 0, TAU)
  context.fill()
  context.restore()
  context.save()
  for (let index = 0; index < 7; index += 1) {
    const y = horizon + 0.028 * h + index * 0.027 * h
    const width = w * (0.029 - index * 0.0021) + 3
    const alpha =
      (0.26 - index * 0.026) *
      (0.72 + 0.28 * Math.sin(elapsed * 0.0009 + index * 1.1))
    context.fillStyle = `rgba(233, 211, 163, ${Math.max(0, alpha).toFixed(3)})`
    context.beginPath()
    context.ellipse(
      w * 0.8 + Math.sin(elapsed * 0.0006 + index) * 4,
      y,
      width,
      1.3,
      0,
      0,
      TAU,
    )
    context.fill()
  }
  context.restore()

  // 水的横纹
  context.save()
  context.lineCap = 'round'
  for (let index = 0; index < 22; index += 1) {
    const y = horizon + (0.015 + seeded(index + 8, 17) * 0.29) * h
    const x = seeded(index + 4, 21) * w
    const length = w * (0.025 + seeded(index + 22, 29) * 0.12)
    const alpha = 0.07 + seeded(index + 35, 41) * 0.13
    context.strokeStyle = `rgba(148, 186, 183, ${alpha.toFixed(3)})`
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

  // 船与游者
  const roamTime = Math.max(0, elapsed - PHASE_STARTS[3])
  const roam = elapsed >= PHASE_STARTS[3]
  const boatX =
    w * 0.39 + w * 0.055 * Math.sin(roamTime * 0.0001)
  const boatY = horizon + 0.043 * h
  const boatSize = clamp(Math.min(w * 0.095, h * 0.085), 42, 88)
  drawSkiff(context, boatX, boatY, boatSize, elapsed, roam)

  // 前景的芦草
  context.save()
  context.strokeStyle = 'rgba(4, 14, 19, 0.88)'
  context.lineCap = 'round'
  for (let index = 0; index < 8; index += 1) {
    for (const side of [-1, 1]) {
      const baseX = w * 0.5 + side * w * (0.42 + index * 0.022)
      const height = h * (0.065 + seeded(index + 4, side + 7) * 0.07)
      const bend = Math.sin(elapsed * 0.0006 + index + side) * 7
      context.lineWidth = 1.3 + seeded(index + 3, side + 11) * 0.8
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

  context.restore()
}

function drawVeil(
  context: CanvasRenderingContext2D,
  layout: WudeLayout,
  elapsed: number,
) {
  let alpha = 0
  if (elapsed >= 11500 && elapsed < 14700) {
    alpha = smoothstep(11500, 14700, elapsed)
  } else if (elapsed >= 14700 && elapsed < 15000) {
    alpha = 1
  } else if (elapsed >= 15000 && elapsed < 18000) {
    alpha = 1 - smoothstep(15000, 18000, elapsed)
  }
  if (alpha < 0.002) return
  context.save()
  context.fillStyle = `rgba(4, 11, 16, ${alpha.toFixed(3)})`
  context.fillRect(0, 0, layout.width, layout.height)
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
  const phase = phaseAt(elapsed)
  if (phase >= 2) {
    drawMoon(context, layout, elapsed)
    drawPanorama(context, layout, elapsed)
  } else {
    drawVignetteStage(context, layout, elapsed)
  }
  drawVeil(context, layout, elapsed)
}
