import {
  drawAmbient,
  drawAsh,
  drawNineThoughts,
  drawSkeleton,
  figureBreath,
  getFigurePaths,
  setFigureTransform,
  type BuJingLayout,
} from './scenes'

/**
 * 「不净观」写实版。
 * 同一具人形，换一种看法：不是身体里写着名字，而是脏腑、血脉、
 * 腐败与白骨一件一件出现。仍然只用 Canvas 2D，不引入图像。
 */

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

/* --------------------------------------------------------------------------
   净相：先是一具有血有肉的人形
   -------------------------------------------------------------------------- */

function drawRealFill(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
  kind: 'healthy' | 'corpse',
) {
  if (alpha <= 0.002) return
  const paths = getFigurePaths()
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))

  const wash = context.createLinearGradient(-80, -300, 80, 300)
  if (kind === 'healthy') {
    wash.addColorStop(0, '#e5c1a4')
    wash.addColorStop(0.3, '#dfb394')
    wash.addColorStop(0.65, '#d29f80')
    wash.addColorStop(1, '#b47f63')
  } else {
    wash.addColorStop(0, '#d8cebc')
    wash.addColorStop(0.35, '#cbbda9')
    wash.addColorStop(0.68, '#b7a795')
    wash.addColorStop(1, '#9c8b7c')
  }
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

  // 胸口的柔光和身侧的一点阴影，让薄皮有一点厚度
  context.save()
  context.clip(paths.torso)
  const glow = context.createRadialGradient(-18, -137, 2, -15, -97, 115)
  glow.addColorStop(
    0,
    kind === 'healthy'
      ? 'rgba(255, 236, 208, 0.28)'
      : 'rgba(242, 234, 218, 0.16)',
  )
  glow.addColorStop(1, 'rgba(255, 236, 208, 0)')
  context.fillStyle = glow
  context.fillRect(-90, -200, 180, 330)
  const shade = context.createLinearGradient(-70, 0, 70, 0)
  shade.addColorStop(0, 'rgba(91, 53, 36, 0.05)')
  shade.addColorStop(0.64, 'rgba(91, 53, 36, 0)')
  shade.addColorStop(1, 'rgba(76, 44, 30, 0.2)')
  context.fillStyle = shade
  context.fillRect(-90, -200, 180, 370)
  context.restore()
  context.restore()
}

function drawRealFaceAndHair(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  const paths = getFigurePaths()
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))

  // 短发。用一条略不规则的发际线，不把整颗头涂成同一个圆。
  context.save()
  context.clip(paths.head)
  const hair = new Path2D()
  hair.moveTo(-42, -304)
  hair.lineTo(-39, -274)
  hair.bezierCurveTo(-31, -282, -22, -278, -14, -283)
  hair.bezierCurveTo(-5, -288, 4, -288, 11, -282)
  hair.bezierCurveTo(20, -285, 28, -275, 38, -273)
  hair.lineTo(42, -304)
  hair.closePath()
  context.fillStyle = '#4a3225'
  context.fill(hair)
  context.strokeStyle = 'rgba(30, 21, 15, 0.42)'
  context.lineWidth = 1.1
  for (let index = 0; index < 9; index += 1) {
    const x = -30 + index * 7.4
    context.beginPath()
    context.moveTo(x, -296 + Math.abs(index - 4) * 0.8)
    context.quadraticCurveTo(x + 3, -289, x + 1.5, -279)
    context.stroke()
  }
  context.restore()

  // 耳
  context.strokeStyle = 'rgba(76, 49, 34, 0.64)'
  context.lineWidth = 1.4
  for (const side of [-1, 1]) {
    context.beginPath()
    context.ellipse(side * 35, -251, 4.7, 9, side * 0.06, 0, TAU)
    context.stroke()
    context.beginPath()
    context.arc(side * 34, -251, 2.4, side > 0 ? -0.9 : Math.PI - 0.9, side > 0 ? 1.3 : Math.PI + 1.3)
    context.stroke()
  }

  // 眉、闭着的眼、鼻、唇
  context.strokeStyle = 'rgba(65, 42, 29, 0.66)'
  context.lineWidth = 1.35
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * 26, -273)
    context.quadraticCurveTo(side * 17, -279, side * 8, -274)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 24, -261)
    context.quadraticCurveTo(side * 16, -256, side * 8, -261)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 22, -266)
    context.quadraticCurveTo(side * 17, -269, side * 11, -267)
    context.stroke()
  }
  context.beginPath()
  context.moveTo(0, -262)
  context.quadraticCurveTo(-4, -249, 0, -245)
  context.quadraticCurveTo(4, -246, 4, -249)
  context.stroke()
  context.beginPath()
  context.moveTo(-10, -237)
  context.quadraticCurveTo(0, -241, 10, -237)
  context.stroke()
  context.beginPath()
  context.moveTo(-7, -232)
  context.quadraticCurveTo(0, -229, 7, -232)
  context.stroke()

  // 锁骨与肚脐，不画得更露骨
  context.strokeStyle = 'rgba(90, 59, 41, 0.35)'
  context.lineWidth = 1.35
  context.beginPath()
  context.moveTo(-43, -166)
  context.quadraticCurveTo(-22, -174, 0, -170)
  context.quadraticCurveTo(22, -174, 43, -166)
  context.stroke()
  context.beginPath()
  context.arc(0, 36, 1.7, 0.3, Math.PI - 0.3)
  context.stroke()

  // 一点膝与肘的线，不把四肢画成光滑塑料
  context.strokeStyle = 'rgba(91, 57, 39, 0.22)'
  context.lineWidth = 1.1
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * 79, -46)
    context.quadraticCurveTo(side * 84, -38, side * 80, -31)
    context.stroke()
    context.beginPath()
    context.moveTo(side * 37, 190)
    context.quadraticCurveTo(side * 31, 198, side * 38, 204)
    context.stroke()
  }
  context.restore()
}

function drawRealOutline(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  const paths = getFigurePaths()
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.strokeStyle = 'rgba(56, 38, 28, 0.84)'
  context.lineWidth = Math.max(2, 1.55 / layout.scale)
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
   脏腑：心、肺、肝、胃、肠、肾、膀胱与脑
   -------------------------------------------------------------------------- */

function drawLung(
  context: CanvasRenderingContext2D,
  side: -1 | 1,
  elapsed: number,
) {
  context.save()
  context.scale(side, 1)

  const lung = new Path2D()
  lung.moveTo(12, -170)
  lung.bezierCurveTo(32, -176, 54, -160, 57, -128)
  lung.bezierCurveTo(59, -102, 48, -79, 31, -66)
  lung.bezierCurveTo(20, -77, 13, -102, 12, -132)
  lung.closePath()
  const fill = context.createLinearGradient(8, -170, 56, -66)
  fill.addColorStop(0, 'rgba(205, 155, 137, 0.94)')
  fill.addColorStop(0.48, 'rgba(183, 125, 112, 0.92)')
  fill.addColorStop(1, 'rgba(143, 91, 85, 0.9)')
  context.fillStyle = fill
  context.fill(lung)
  context.strokeStyle = 'rgba(88, 51, 38, 0.62)'
  context.lineWidth = 1.6
  context.stroke(lung)

  // 支气管
  context.save()
  context.clip(lung)
  context.strokeStyle = 'rgba(98, 56, 44, 0.48)'
  context.lineWidth = 2.4
  context.beginPath()
  context.moveTo(13, -154)
  context.quadraticCurveTo(25, -140, 32, -127)
  context.quadraticCurveTo(42, -119, 47, -108)
  context.stroke()
  context.lineWidth = 1.35
  for (const branch of [
    [26, -143, 40, -145, 49, -137],
    [34, -129, 45, -134, 53, -127],
    [39, -116, 29, -108, 23, -98],
    [46, -109, 38, -95, 34, -88],
  ] as const) {
    context.beginPath()
    context.moveTo(branch[0], branch[1])
    context.quadraticCurveTo(branch[2], branch[3], branch[4], branch[5])
    context.stroke()
  }
  context.restore()

  // 一点点肺叶之间的缝
  context.strokeStyle = 'rgba(107, 61, 54, 0.3)'
  context.lineWidth = 1.25
  context.beginPath()
  context.moveTo(24, -162)
  context.quadraticCurveTo(44, -130, 40, -77)
  context.stroke()
  context.restore()

  // 给呼吸一点微动
  void elapsed
}

function drawBrain(context: CanvasRenderingContext2D) {
  context.save()
  context.translate(0, -258)
  const brain = context.createRadialGradient(-11, -16, 2, 0, 0, 45)
  brain.addColorStop(0, 'rgba(214, 176, 153, 0.96)')
  brain.addColorStop(0.6, 'rgba(187, 139, 122, 0.96)')
  brain.addColorStop(1, 'rgba(150, 104, 95, 0.95)')
  context.fillStyle = brain
  context.beginPath()
  context.ellipse(0, 0, 30, 34, 0, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(90, 54, 44, 0.66)'
  context.lineWidth = 1.6
  context.stroke()

  context.save()
  context.beginPath()
  context.ellipse(0, 0, 29, 33, 0, 0, TAU)
  context.clip()
  context.strokeStyle = 'rgba(100, 61, 52, 0.5)'
  context.lineWidth = 1.4
  context.beginPath()
  context.moveTo(0, -34)
  context.bezierCurveTo(4, -20, -5, -10, 0, 2)
  context.bezierCurveTo(5, 13, -3, 24, 0, 34)
  context.stroke()
  for (const side of [-1, 1]) {
    context.save()
    context.scale(side, 1)
    for (let index = 0; index < 5; index += 1) {
      const y = -26 + index * 11
      context.beginPath()
      context.moveTo(4, y)
      context.bezierCurveTo(13, y - 8, 23, y - 3, 27, y + 3)
      context.bezierCurveTo(19, y + 9, 10, y + 6, 4, y + 1)
      context.stroke()
    }
    context.restore()
  }
  context.restore()

  context.fillStyle = 'rgba(172, 121, 103, 0.94)'
  context.beginPath()
  context.ellipse(-15, 24, 14, 9, 0.2, 0, TAU)
  context.fill()
  context.beginPath()
  context.ellipse(15, 24, 14, 9, -0.2, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(94, 57, 47, 0.55)'
  context.lineWidth = 1.3
  context.stroke()

  context.strokeStyle = 'rgba(142, 97, 82, 0.9)'
  context.lineWidth = 6
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(0, 30)
  context.quadraticCurveTo(0, 40, 0, 46)
  context.stroke()
  context.restore()
}

function drawAnatomy(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))
  context.lineJoin = 'round'
  context.lineCap = 'round'

  // 气管
  context.strokeStyle = 'rgba(117, 82, 64, 0.68)'
  context.lineWidth = 8
  context.beginPath()
  context.moveTo(0, -207)
  context.lineTo(0, -154)
  context.stroke()
  context.strokeStyle = 'rgba(219, 182, 153, 0.94)'
  context.lineWidth = 4.2
  context.stroke()
  context.strokeStyle = 'rgba(125, 84, 62, 0.55)'
  context.lineWidth = 1.2
  for (let y = -200; y < -159; y += 7) {
    context.beginPath()
    context.moveTo(-4.5, y)
    context.quadraticCurveTo(0, y - 2.2, 4.5, y)
    context.stroke()
  }

  drawBrain(context)
  drawLung(context, -1, elapsed)
  drawLung(context, 1, elapsed)

  // 肝：身体右侧的一大块暗红
  const liver = new Path2D()
  liver.moveTo(-49, -77)
  liver.bezierCurveTo(-32, -92, -7, -86, 6, -72)
  liver.bezierCurveTo(13, -58, 11, -39, -4, -29)
  liver.bezierCurveTo(-22, -17, -42, -25, -52, -42)
  liver.bezierCurveTo(-60, -58, -58, -70, -49, -77)
  liver.closePath()
  const liverFill = context.createLinearGradient(-58, -85, 0, -25)
  liverFill.addColorStop(0, 'rgba(128, 71, 54, 0.96)')
  liverFill.addColorStop(0.55, 'rgba(110, 59, 45, 0.96)')
  liverFill.addColorStop(1, 'rgba(83, 44, 36, 0.95)')
  context.fillStyle = liverFill
  context.fill(liver)
  context.strokeStyle = 'rgba(66, 37, 28, 0.7)'
  context.lineWidth = 1.6
  context.stroke(liver)
  context.strokeStyle = 'rgba(221, 164, 122, 0.22)'
  context.lineWidth = 1.3
  context.beginPath()
  context.moveTo(-48, -73)
  context.bezierCurveTo(-30, -84, -8, -78, 3, -67)
  context.stroke()

  // 胃：肝的另一侧，弯弯的一袋
  const stomach = new Path2D()
  stomach.moveTo(18, -73)
  stomach.bezierCurveTo(35, -70, 50, -52, 48, -31)
  stomach.bezierCurveTo(48, -10, 35, 3, 21, -6)
  stomach.bezierCurveTo(22, -20, 13, -35, 11, -51)
  stomach.closePath()
  const stomachFill = context.createLinearGradient(12, -75, 49, -5)
  stomachFill.addColorStop(0, 'rgba(211, 158, 135, 0.95)')
  stomachFill.addColorStop(0.55, 'rgba(184, 120, 102, 0.95)')
  stomachFill.addColorStop(1, 'rgba(143, 87, 79, 0.92)')
  context.fillStyle = stomachFill
  context.fill(stomach)
  context.strokeStyle = 'rgba(92, 55, 43, 0.62)'
  context.lineWidth = 1.5
  context.stroke(stomach)
  context.strokeStyle = 'rgba(255, 215, 183, 0.25)'
  context.lineWidth = 1.4
  context.beginPath()
  context.moveTo(23, -66)
  context.quadraticCurveTo(34, -47, 31, -18)
  context.stroke()

  // 肾与输尿管
  for (const side of [-1, 1]) {
    context.save()
    context.scale(side, 1)
    const kidney = new Path2D()
    kidney.moveTo(27, -8)
    kidney.bezierCurveTo(40, -13, 47, 2, 43, 19)
    kidney.bezierCurveTo(39, 31, 25, 33, 21, 20)
    kidney.bezierCurveTo(18, 8, 19, -2, 27, -8)
    kidney.closePath()
    const kidneyFill = context.createLinearGradient(18, -10, 45, 32)
    kidneyFill.addColorStop(0, 'rgba(165, 99, 82, 0.96)')
    kidneyFill.addColorStop(1, 'rgba(121, 67, 57, 0.95)')
    context.fillStyle = kidneyFill
    context.fill(kidney)
    context.strokeStyle = 'rgba(86, 49, 39, 0.62)'
    context.lineWidth = 1.35
    context.stroke(kidney)
    context.strokeStyle = 'rgba(224, 163, 131, 0.22)'
    context.lineWidth = 1.1
    context.beginPath()
    context.moveTo(31, -3)
    context.quadraticCurveTo(42, 8, 35, 23)
    context.stroke()
    context.restore()
  }

  // 小肠：一条盘起来的软管
  context.strokeStyle = 'rgba(133, 82, 66, 0.58)'
  context.lineWidth = 11
  for (let row = 0; row < 4; row += 1) {
    const y = 8 + row * 20
    context.beginPath()
    context.moveTo(25, y)
    context.bezierCurveTo(-7, y - 8, -37, y + 3, -17, y + 12)
    context.bezierCurveTo(2, y + 19, 31, y + 11, 21, y + 1)
    context.stroke()
  }
  context.strokeStyle = 'rgba(200, 141, 119, 0.95)'
  context.lineWidth = 7.5
  for (let row = 0; row < 4; row += 1) {
    const y = 8 + row * 20
    context.beginPath()
    context.moveTo(25, y)
    context.bezierCurveTo(-7, y - 8, -37, y + 3, -17, y + 12)
    context.bezierCurveTo(2, y + 19, 31, y + 11, 21, y + 1)
    context.stroke()
  }
  context.strokeStyle = 'rgba(255, 226, 188, 0.24)'
  context.lineWidth = 1.2
  for (let row = 0; row < 4; row += 1) {
    const y = 8 + row * 20
    context.beginPath()
    context.moveTo(18, y - 5)
    context.bezierCurveTo(-5, y - 9, -26, y, -15, y + 8)
    context.stroke()
  }

  // 大肠外框（升、横、降、乙状）
  context.strokeStyle = 'rgba(148, 94, 77, 0.55)'
  context.lineWidth = 15
  context.beginPath()
  context.moveTo(-41, 91)
  context.bezierCurveTo(-48, 56, -45, 25, -39, 7)
  context.quadraticCurveTo(-36, -2, -22, -1)
  context.lineTo(23, -1)
  context.quadraticCurveTo(39, 0, 40, 14)
  context.bezierCurveTo(45, 37, 45, 65, 38, 88)
  context.bezierCurveTo(33, 101, 22, 104, 8, 103)
  context.stroke()
  context.strokeStyle = 'rgba(183, 126, 106, 0.94)'
  context.lineWidth = 10.5
  context.stroke()
  context.strokeStyle = 'rgba(252, 213, 173, 0.22)'
  context.lineWidth = 1.3
  for (let index = 0; index < 5; index += 1) {
    const y = 10 + index * 16
    context.beginPath()
    context.moveTo(-47, y)
    context.quadraticCurveTo(-41, y - 4, -36, y)
    context.stroke()
    context.beginPath()
    context.moveTo(44, y)
    context.quadraticCurveTo(38, y - 4, 34, y)
    context.stroke()
  }

  // 膀胱与输尿管
  context.strokeStyle = 'rgba(131, 86, 65, 0.55)'
  context.lineWidth = 2.2
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(side * 28, 23)
    context.bezierCurveTo(side * 25, 49, side * 12, 75, side * 3, 96)
    context.stroke()
  }
  context.fillStyle = 'rgba(188, 161, 105, 0.84)'
  context.beginPath()
  context.ellipse(0, 104, 15, 18, 0, 0, TAU)
  context.fill()
  context.strokeStyle = 'rgba(99, 72, 44, 0.55)'
  context.lineWidth = 1.4
  context.stroke()

  // 心：比别的内脏多一分动
  const pulse = 1 + Math.sin(elapsed * 0.0042) * 0.013
  context.save()
  context.translate(5, -113)
  context.scale(pulse, pulse)
  const heart = new Path2D()
  heart.moveTo(0, -25)
  heart.bezierCurveTo(-15, -38, -31, -27, -30, -8)
  heart.bezierCurveTo(-29, 9, -12, 21, 2, 35)
  heart.bezierCurveTo(17, 23, 33, 10, 31, -7)
  heart.bezierCurveTo(30, -27, 15, -37, 0, -25)
  heart.closePath()
  const heartFill = context.createLinearGradient(-28, -34, 30, 34)
  heartFill.addColorStop(0, 'rgba(171, 87, 67, 0.98)')
  heartFill.addColorStop(0.5, 'rgba(147, 61, 47, 0.98)')
  heartFill.addColorStop(1, 'rgba(106, 38, 32, 0.98)')
  context.fillStyle = heartFill
  context.fill(heart)
  context.strokeStyle = 'rgba(68, 32, 25, 0.77)'
  context.lineWidth = 1.6
  context.stroke(heart)
  context.strokeStyle = 'rgba(244, 169, 122, 0.32)'
  context.lineWidth = 1.3
  context.beginPath()
  context.moveTo(-14, -21)
  context.bezierCurveTo(-24, -7, -18, 12, -5, 24)
  context.stroke()
  // 主动脉弓
  context.strokeStyle = 'rgba(135, 52, 40, 0.88)'
  context.lineWidth = 5
  context.beginPath()
  context.moveTo(2, -25)
  context.bezierCurveTo(4, -48, 18, -50, 21, -35)
  context.stroke()
  context.strokeStyle = 'rgba(120, 52, 42, 0.71)'
  context.lineWidth = 3.3
  context.beginPath()
  context.moveTo(-7, -27)
  context.quadraticCurveTo(-13, -43, -2, -49)
  context.stroke()
  context.restore()

  // 两条粗些的血管，给后面的“流动”一个落点
  context.strokeStyle = 'rgba(126, 53, 42, 0.42)'
  context.lineWidth = 2.3
  context.beginPath()
  context.moveTo(4, -96)
  context.bezierCurveTo(1, -62, 1, -25, 0, 24)
  context.stroke()
  context.beginPath()
  context.moveTo(4, -124)
  context.bezierCurveTo(0, -162, 0, -185, 0, -204)
  context.stroke()
  context.restore()
}

/* --------------------------------------------------------------------------
   流动：空气入肺、饮食入胃、血行周身、浊水下出
   -------------------------------------------------------------------------- */

interface RealFlow {
  points: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ]
  color: string
}

const REAL_FLOWS: readonly RealFlow[] = [
  {
    points: [
      [0, -226],
      [-2, -198],
      [-4, -175],
      [-23, -136],
    ],
    color: 'rgba(99, 131, 126, 0.9)',
  },
  {
    points: [
      [0, -226],
      [2, -198],
      [4, -175],
      [23, -136],
    ],
    color: 'rgba(99, 131, 126, 0.9)',
  },
  {
    points: [
      [0, -230],
      [-2, -190],
      [3, -132],
      [19, -72],
    ],
    color: 'rgba(154, 101, 59, 0.9)',
  },
  {
    points: [
      [23, -50],
      [8, -20],
      [-22, 8],
      [-8, 46],
    ],
    color: 'rgba(154, 101, 59, 0.9)',
  },
  {
    points: [
      [5, 58],
      [-20, 79],
      [18, 91],
      [0, 106],
    ],
    color: 'rgba(154, 101, 59, 0.9)',
  },
  {
    points: [
      [4, -124],
      [-2, -160],
      [2, -190],
      [0, -218],
    ],
    color: 'rgba(177, 66, 52, 0.88)',
  },
  {
    points: [
      [-5, -108],
      [-44, -143],
      [-69, -84],
      [-77, -34],
    ],
    color: 'rgba(177, 66, 52, 0.82)',
  },
  {
    points: [
      [13, -106],
      [44, -140],
      [68, -78],
      [75, -33],
    ],
    color: 'rgba(177, 66, 52, 0.82)',
  },
  {
    points: [
      [0, -89],
      [-4, -30],
      [3, 42],
      [1, 124],
    ],
    color: 'rgba(177, 66, 52, 0.86)',
  },
  {
    points: [
      [-28, 10],
      [-23, 37],
      [-11, 73],
      [0, 95],
    ],
    color: 'rgba(172, 145, 75, 0.88)',
  },
  {
    points: [
      [28, 10],
      [23, 37],
      [11, 73],
      [0, 95],
    ],
    color: 'rgba(172, 145, 75, 0.88)',
  },
]

function cubicPoint(
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number],
  d: readonly [number, number],
  t: number,
) {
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
  ] as const
}

function drawRealFlow(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  const flowTime = Math.max(0, elapsed - 13500)
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout)
  context.lineCap = 'round'

  for (let pathIndex = 0; pathIndex < REAL_FLOWS.length; pathIndex += 1) {
    const flow = REAL_FLOWS[pathIndex]
    const [a, b, c, d] = flow.points
    context.save()
    context.strokeStyle = 'rgba(91, 65, 45, 0.12)'
    context.lineWidth = 1.15
    context.setLineDash([2.5, 5])
    context.beginPath()
    context.moveTo(a[0], a[1])
    context.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1])
    context.stroke()
    context.restore()

    for (let dot = 0; dot < 3; dot += 1) {
      const t = (flowTime * 0.00019 + dot / 3 + pathIndex * 0.13) % 1
      const point = cubicPoint(a, b, c, d, t)
      const fade = Math.sin(Math.PI * t) ** 0.65
      context.save()
      context.globalAlpha *= fade
      context.fillStyle = flow.color
      context.beginPath()
      context.arc(point[0], point[1], 2.1 + (pathIndex % 3) * 0.4, 0, TAU)
      context.fill()
      context.restore()
    }
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   九想：腐坏不是在最后才出现，而是一秒一秒地发生
   -------------------------------------------------------------------------- */

function drawClip(
  context: CanvasRenderingContext2D,
  path: Path2D,
  paint: () => void,
) {
  context.save()
  context.clip(path)
  paint()
  context.restore()
}

function drawDecaySurface(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
) {
  const paths = getFigurePaths()
  const bruise =
    smoothstep(22500, 24300, elapsed) * (1 - smoothstep(26400, 27900, elapsed))
  const veins =
    smoothstep(23400, 25200, elapsed) * (1 - smoothstep(26400, 27900, elapsed))
  const blisters =
    smoothstep(23800, 25100, elapsed) * (1 - smoothstep(26200, 27800, elapsed))
  const drips =
    smoothstep(24500, 26200, elapsed) * (1 - smoothstep(26600, 28000, elapsed))
  const maggots =
    smoothstep(25400, 26600, elapsed) * (1 - smoothstep(27000, 28200, elapsed))
  const tendons =
    smoothstep(26300, 27400, elapsed) * (1 - smoothstep(28000, 29100, elapsed))

  if (
    bruise + veins + blisters + drips + maggots + tendons <
    0.01
  ) {
    return
  }

  context.save()
  setFigureTransform(context, layout, figureBreath(elapsed))

  const mottle = new Path2D()
  mottle.addPath(paths.torso)
  mottle.addPath(paths.head)
  mottle.addPath(paths.neck)
  mottle.addPath(paths.arm)
  mottle.addPath(paths.foot)
  const mirrored = new DOMMatrix()
  mirrored.scaleSelf(-1, 1)
  mottle.addPath(paths.arm, mirrored)
  mottle.addPath(paths.foot, mirrored)

  drawClip(context, mottle, () => {
    if (bruise > 0.002) {
      context.save()
      context.globalCompositeOperation = 'multiply'
      for (let index = 0; index < 22; index += 1) {
        const x = -60 + seeded(index + 3, 5) * 120
        const y = -168 + seeded(index + 7, 11) * 275
        const rx = 7 + seeded(index + 12, 17) * 20
        const ry = 6 + seeded(index + 19, 23) * 16
        const kind = index % 3
        context.fillStyle =
          kind === 0
            ? `rgba(86, 99, 84, ${(0.17 * bruise).toFixed(3)})`
            : kind === 1
              ? `rgba(90, 63, 86, ${(0.21 * bruise).toFixed(3)})`
              : `rgba(128, 72, 60, ${(0.19 * bruise).toFixed(3)})`
        context.beginPath()
        context.ellipse(
          x,
          y,
          rx,
          ry,
          seeded(index + 5, 31) * 0.7,
          0,
          TAU,
        )
        context.fill()
      }
      context.restore()
    }

    if (veins > 0.002) {
      context.save()
      context.strokeStyle = `rgba(77, 53, 70, ${(0.37 * veins).toFixed(3)})`
      context.lineWidth = 1.1
      context.lineCap = 'round'
      for (let index = 0; index < 9; index += 1) {
        const x = -45 + seeded(index + 21, 7) * 90
        const y = -140 + seeded(index + 27, 19) * 220
        context.beginPath()
        context.moveTo(x, y)
        context.bezierCurveTo(
          x + 6,
          y + 13,
          x - 5,
          y + 21,
          x + 4,
          y + 36,
        )
        context.stroke()
        context.beginPath()
        context.moveTo(x + 4, y + 20)
        context.quadraticCurveTo(x + 15, y + 18, x + 16, y + 30)
        context.stroke()
      }
      context.restore()
    }

    if (blisters > 0.002) {
      for (let index = 0; index < 13; index += 1) {
        const x = -52 + seeded(index + 37, 13) * 104
        const y = -140 + seeded(index + 43, 17) * 208
        const radius = 2.4 + seeded(index + 51, 23) * 3.4
        context.fillStyle = `rgba(206, 169, 127, ${(0.78 * blisters).toFixed(3)})`
        context.beginPath()
        context.ellipse(x, y, radius, radius * 0.72, index * 0.4, 0, TAU)
        context.fill()
        context.strokeStyle = `rgba(104, 47, 41, ${(0.58 * blisters).toFixed(3)})`
        context.lineWidth = 0.9
        context.stroke()
        context.fillStyle = `rgba(123, 46, 40, ${(0.58 * blisters).toFixed(3)})`
        context.beginPath()
        context.arc(x + radius * 0.15, y + radius * 0.1, radius * 0.28, 0, TAU)
        context.fill()
      }
    }

    if (drips > 0.002) {
      context.save()
      context.strokeStyle = `rgba(116, 46, 39, ${(0.62 * drips).toFixed(3)})`
      context.lineCap = 'round'
      for (const [x, y, length] of [
        [-12, -221, 45],
        [9, -224, 57],
        [-37, -66, 32],
        [28, -35, 48],
        [33, 54, 27],
      ] as const) {
        context.lineWidth = 3.2
        context.beginPath()
        context.moveTo(x, y)
        context.bezierCurveTo(
          x + 3,
          y + length * 0.35,
          x - 2,
          y + length * 0.62,
          x + 1,
          y + length,
        )
        context.stroke()
        context.fillStyle = `rgba(116, 46, 39, ${(0.58 * drips).toFixed(3)})`
        context.beginPath()
        context.ellipse(x + 1, y + length + 4, 3, 4.5, 0, 0, TAU)
        context.fill()
      }
      context.restore()
    }

    if (maggots > 0.002) {
      for (let index = 0; index < 28; index += 1) {
        const x =
          -48 + seeded(index + 53, 7) * 96 + Math.sin(elapsed * 0.006 + index) * 2.2
        const y =
          -84 + seeded(index + 61, 11) * 164 + Math.cos(elapsed * 0.007 + index) * 2
        context.save()
        context.translate(x, y)
        context.rotate(Math.sin(elapsed * 0.004 + index * 1.7) * 0.9)
        context.fillStyle = `rgba(240, 222, 188, ${(0.82 * maggots).toFixed(3)})`
        context.strokeStyle = `rgba(87, 53, 36, ${(0.74 * maggots).toFixed(3)})`
        context.lineWidth = 0.85
        context.beginPath()
        context.ellipse(0, 0, 3.5, 1.5, 0, 0, TAU)
        context.fill()
        context.stroke()
        context.restore()
      }
    }

    if (tendons > 0.002) {
      context.save()
      context.strokeStyle = `rgba(193, 143, 100, ${(0.7 * tendons).toFixed(3)})`
      context.lineWidth = 2.1
      context.lineCap = 'round'
      for (const [x1, y1, x2, y2] of [
        [-56, -79, -71, 93],
        [57, -79, 69, 91],
        [-34, 143, -38, 258],
        [34, 143, 38, 258],
        [0, -198, 0, -210],
      ] as const) {
        context.beginPath()
        context.moveTo(x1, y1)
        context.bezierCurveTo(
          x1 + 9,
          y1 + (y2 - y1) * 0.34,
          x2 - 8,
          y2 - (y2 - y1) * 0.22,
          x2,
          y2,
        )
        context.stroke()
      }
      context.restore()
    }
  })

  context.restore()
}

function drawBoneBits(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
  alpha: number,
) {
  if (alpha <= 0.002) return
  context.save()
  context.globalAlpha *= alpha
  setFigureTransform(context, layout, figureBreath(elapsed))
  context.strokeStyle = 'rgba(65, 47, 34, 0.7)'
  context.lineWidth = 3
  context.lineCap = 'round'
  const drift = smoothstep(27300, 28200, elapsed)
  for (let index = 0; index < 8; index += 1) {
    const x = [-84, 86, -74, 82, 62, -58, 18, -21][index] + drift * [-5, 5, 5, -5, 8, -8, 12, -12][index]
    const y = [-52, -40, 84, 105, 176, 184, 252, 254][index] + drift * [6, -5, 7, -7, 10, -10, 8, -8][index]
    context.save()
    context.translate(x, y)
    context.rotate([0.4, -0.3, 0.2, -0.4, 0.7, -0.6, 0.2, -0.25][index])
    context.beginPath()
    context.moveTo(-8, 0)
    context.quadraticCurveTo(-5, -4, 0, -4)
    context.lineTo(7, -4)
    context.quadraticCurveTo(10, 0, 7, 4)
    context.lineTo(0, 4)
    context.quadraticCurveTo(-5, 4, -8, 0)
    context.stroke()
    context.restore()
  }
  context.restore()
}

/* --------------------------------------------------------------------------
   把写实版的五幕放回它自己的时间线（由 realSceneElapsed 分段拉长）
   -------------------------------------------------------------------------- */

export function drawBuJingRealScene(
  context: CanvasRenderingContext2D,
  layout: BuJingLayout,
  elapsed: number,
) {
  context.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0)
  context.clearRect(0, 0, layout.width, layout.height)

  const healthyFill = 1 - smoothstep(6500, 10800, elapsed)
  const corpseFill =
    smoothstep(21600, 22800, elapsed) *
    (1 - smoothstep(26400, 28100, elapsed))
  const featureAlpha = Math.max(healthyFill, corpseFill)
  const anatomyAlpha =
    smoothstep(7000, 11600, elapsed) *
    (1 - smoothstep(21800, 23200, elapsed))
  const anatomyBones =
    0.19 *
    smoothstep(7500, 11600, elapsed) *
    (1 - smoothstep(21700, 23200, elapsed))
  const flowAlpha =
    smoothstep(13500, 15900, elapsed) *
    (1 - smoothstep(20700, 22300, elapsed))
  const outlineAlpha = 1 - smoothstep(26200, 28500, elapsed)
  const decayBones =
    smoothstep(25700, 27200, elapsed) *
    (1 - smoothstep(29400, 31700, elapsed))
  const ashAlpha =
    smoothstep(28800, 30400, elapsed) *
    (1 - smoothstep(33500, 37200, elapsed))
  const listAlpha =
    smoothstep(21500, 22600, elapsed) *
    (1 - smoothstep(30300, 32000, elapsed))
  const ghostAlpha = smoothstep(30500, 34500, elapsed) * 0.38

  drawAmbient(context, layout, elapsed)

  // 透光的皮下面，先有骨架，再有脏腑；皮还完整时都被它盖住。
  if (anatomyBones > 0.002) drawSkeleton(context, layout, elapsed, anatomyBones)
  if (anatomyAlpha > 0.002) drawAnatomy(context, layout, elapsed, anatomyAlpha)
  if (flowAlpha > 0.002) drawRealFlow(context, layout, elapsed, flowAlpha)
  if (healthyFill > 0.002) drawRealFill(context, layout, elapsed, healthyFill, 'healthy')
  if (corpseFill > 0.002) drawRealFill(context, layout, elapsed, corpseFill, 'corpse')
  if (featureAlpha > 0.002) drawRealFaceAndHair(context, layout, elapsed, featureAlpha)
  if (outlineAlpha > 0.002) drawRealOutline(context, layout, elapsed, outlineAlpha)

  drawDecaySurface(context, layout, elapsed)

  if (decayBones > 0.002) drawSkeleton(context, layout, elapsed, decayBones)
  drawBoneBits(
    context,
    layout,
    elapsed,
    smoothstep(27400, 28200, elapsed) * (1 - smoothstep(29000, 30100, elapsed)),
  )
  if (ashAlpha > 0.002) drawAsh(context, layout, elapsed)
  if (listAlpha > 0.002) drawNineThoughts(context, layout, elapsed, listAlpha)

  // 骨与灰都过去后，只剩淡淡的一具形
  if (ghostAlpha > 0.002) {
    drawRealOutline(context, layout, elapsed, ghostAlpha)
    context.save()
    context.globalAlpha *= ghostAlpha
    context.strokeStyle = 'rgba(95, 73, 52, 0.55)'
    context.lineWidth = 1.2
    context.font = `500 12px ${SERIF}`
    context.textAlign = 'center'
    context.fillText('…', layout.centerX, layout.centerY + layout.figureHeight * 0.44)
    context.restore()
  }
}
