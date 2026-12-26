/**
 * 「非我」所用的主要身分。
 * 每个图标都画在一个 100 × 100 的局部方框里，中心在 (0, 0)；
 * home 是它在 600 高的人形里的位置。
 */

export type BodyPartId =
  | 'hair'
  | 'teeth'
  | 'tear'
  | 'brain'
  | 'skin'
  | 'flesh'
  | 'sweat'
  | 'sinew'
  | 'bone'
  | 'marrow'
  | 'heart'
  | 'blood'
  | 'lung'
  | 'liver'
  | 'gall'
  | 'stomach'
  | 'intestine'
  | 'kidney'
  | 'pus'

export interface BodyPartDef {
  id: BodyPartId
  label: string
  home: [number, number]
  draw: (context: CanvasRenderingContext2D) => void
}

const INK = '#2c211b'

const COLORS = {
  bone: 'rgba(248, 239, 222, 0.96)',
  skin: 'rgba(207, 161, 136, 0.82)',
  flesh: 'rgba(180, 112, 93, 0.76)',
  sinew: 'rgba(191, 145, 114, 0.75)',
  marrow: 'rgba(169, 97, 79, 0.78)',
  brain: 'rgba(193, 140, 122, 0.78)',
  heart: 'rgba(147, 64, 51, 0.88)',
  liver: 'rgba(127, 73, 55, 0.88)',
  gall: 'rgba(139, 137, 78, 0.84)',
  lung: 'rgba(180, 119, 100, 0.76)',
  stomach: 'rgba(177, 112, 86, 0.85)',
  intestine: 'rgba(185, 129, 107, 0.78)',
  kidney: 'rgba(148, 92, 73, 0.86)',
  blood: 'rgba(144, 47, 37, 0.92)',
  pus: 'rgba(216, 192, 140, 0.9)',
  sweat: 'rgba(138, 168, 174, 0.8)',
  tear: 'rgba(132, 164, 172, 0.8)',
}

function line(
  context: CanvasRenderingContext2D,
  width = 2.4,
  color = INK,
) {
  context.strokeStyle = color
  context.lineWidth = width
}

function cord(
  context: CanvasRenderingContext2D,
  path: string,
  width: number,
) {
  const shape = new Path2D(path)
  context.save()
  line(context, width)
  context.stroke(shape)
  line(context, width * 0.52, COLORS.sinew)
  context.stroke(shape)
  context.restore()
}

function drawHair(context: CanvasRenderingContext2D) {
  line(context, 2.2)
  for (let index = 0; index < 6; index += 1) {
    const offset = index * 6 - 15
    context.beginPath()
    context.moveTo(-23 + offset * 0.7, -37)
    context.bezierCurveTo(
      -45 + offset * 0.7,
      -14,
      28 + offset,
      -4,
      17 + offset * 0.85,
      36,
    )
    context.stroke()
  }
  line(context, 1.1, 'rgba(44, 33, 27, 0.45)')
  context.beginPath()
  context.moveTo(-6, -32)
  context.bezierCurveTo(-18, -11, 20, 0, 12, 28)
  context.stroke()
}

function drawTeeth(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.save()
  context.translate(0, -7)
  context.beginPath()
  context.moveTo(-34, -15)
  context.quadraticCurveTo(0, -31, 34, -15)
  line(context, 3.2, 'rgba(148, 97, 85, 0.65)')
  context.stroke()

  const positions: [number, number, number][] = [
    [-24, -14, -0.16],
    [-8, -20, 0],
    [8, -20, 0],
    [24, -14, 0.16],
  ]
  for (const [x, y, rotation] of positions) {
    context.save()
    context.translate(x, y)
    context.rotate(rotation)
    context.beginPath()
    context.moveTo(-6.6, -5)
    context.bezierCurveTo(-8, -8, -5, -10, -1, -10)
    context.lineTo(1, -10)
    context.bezierCurveTo(5, -10, 8, -8, 6.6, -5)
    context.bezierCurveTo(7.8, 2, 6, 6, 5.4, 15)
    context.bezierCurveTo(4.8, 23, 3.7, 26, 1.5, 26)
    context.bezierCurveTo(0.5, 21, -0.5, 21, -1.5, 26)
    context.bezierCurveTo(-3.7, 26, -4.8, 23, -5.4, 15)
    context.bezierCurveTo(-6, 6, -7.8, 2, -6.6, -5)
    context.closePath()
    context.fillStyle = COLORS.bone
    context.fill()
    line(context, 2.1)
    context.stroke()
    context.restore()
  }
  context.restore()
}

function drawSkin(context: CanvasRenderingContext2D) {
  line(context, 2.3)
  context.beginPath()
  context.moveTo(-36, -19)
  context.bezierCurveTo(-20, -35, 22, -32, 37, -20)
  context.bezierCurveTo(31, -7, 42, 10, 30, 28)
  context.bezierCurveTo(10, 39, -17, 33, -37, 23)
  context.bezierCurveTo(-28, 8, -31, -6, -36, -19)
  context.closePath()
  context.fillStyle = COLORS.skin
  context.fill()
  context.stroke()
  context.save()
  context.strokeStyle = 'rgba(44, 33, 27, 0.28)'
  context.lineWidth = 1.2
  for (const [x, y] of [
    [-22, -15],
    [-8, -23],
    [8, -18],
    [22, -8],
    [-20, 5],
    [-6, 12],
    [14, 6],
    [25, 16],
    [3, 23],
  ]) {
    context.beginPath()
    context.arc(x, y, 1.15, 0, Math.PI * 2)
    context.stroke()
  }
  context.beginPath()
  context.moveTo(24, -18)
  context.quadraticCurveTo(20, 2, 28, 19)
  context.stroke()
  context.restore()
}

function drawFlesh(context: CanvasRenderingContext2D) {
  line(context, 2.3)
  context.beginPath()
  context.moveTo(-38, -8)
  context.bezierCurveTo(-30, -34, 20, -38, 39, -13)
  context.bezierCurveTo(47, 7, 21, 35, -3, 33)
  context.bezierCurveTo(-26, 31, -43, 16, -38, -8)
  context.closePath()
  context.fillStyle = COLORS.flesh
  context.fill()
  context.stroke()
  context.save()
  context.clip()
  context.strokeStyle = 'rgba(44, 33, 27, 0.29)'
  context.lineWidth = 1.3
  for (let index = 0; index < 6; index += 1) {
    context.beginPath()
    context.moveTo(-40 + index * 15, -36)
    context.quadraticCurveTo(-23 + index * 15, -2, -39 + index * 17, 37)
    context.stroke()
  }
  context.restore()
}

function drawSinew(context: CanvasRenderingContext2D) {
  cord(context, 'M -28 35 C -19 6 -6 -20 20 -34', 6.8)
  cord(context, 'M -4 36 C 8 12 21 -10 34 -24', 6.2)
  cord(context, 'M -18 17 C -30 8 -37 -4 -34 -21', 4.8)
}

function drawBone(context: CanvasRenderingContext2D) {
  context.save()
  context.rotate(-0.43)
  context.beginPath()
  context.moveTo(-7, -43)
  context.bezierCurveTo(-18, -44, -23, -34, -18, -27)
  context.bezierCurveTo(-14, -22, -10, -21, -9, -14)
  context.lineTo(-9, 14)
  context.bezierCurveTo(-10, 21, -14, 22, -18, 27)
  context.bezierCurveTo(-23, 34, -18, 44, -7, 43)
  context.bezierCurveTo(0, 47, 13, 45, 18, 36)
  context.bezierCurveTo(22, 30, 17, 22, 11, 17)
  context.lineTo(11, -17)
  context.bezierCurveTo(17, -22, 22, -30, 18, -36)
  context.bezierCurveTo(13, -45, 0, -47, -7, -43)
  context.closePath()
  context.fillStyle = COLORS.bone
  context.fill()
  line(context, 2.4)
  context.stroke()
  context.strokeStyle = 'rgba(44, 33, 27, 0.25)'
  context.lineWidth = 1.25
  context.beginPath()
  context.moveTo(-2, -30)
  context.quadraticCurveTo(3, -3, 0, 24)
  context.stroke()
  context.restore()
}

function drawMarrow(context: CanvasRenderingContext2D) {
  context.save()
  context.rotate(-0.35)
  context.beginPath()
  context.roundRect(-15, -38, 30, 76, 14)
  context.fillStyle = COLORS.bone
  context.fill()
  line(context, 2.4)
  context.stroke()
  context.beginPath()
  context.ellipse(0, 0, 9.5, 25, 0, 0, Math.PI * 2)
  context.fillStyle = COLORS.marrow
  context.fill()
  context.strokeStyle = 'rgba(44, 33, 27, 0.55)'
  context.lineWidth = 1.4
  context.stroke()
  context.strokeStyle = 'rgba(44, 33, 27, 0.28)'
  context.lineWidth = 1.1
  context.beginPath()
  context.moveTo(-4, -17)
  context.quadraticCurveTo(5, -6, -2, 6)
  context.quadraticCurveTo(-7, 15, 3, 22)
  context.stroke()
  context.restore()
}

function drawBrain(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(0, -38)
  context.bezierCurveTo(21, -43, 39, -30, 39, -10)
  context.bezierCurveTo(47, 9, 32, 34, 10, 35)
  context.bezierCurveTo(4, 36, 2, 34, 0, 33)
  context.bezierCurveTo(-2, 34, -5, 36, -10, 35)
  context.bezierCurveTo(-32, 34, -47, 9, -39, -10)
  context.bezierCurveTo(-39, -30, -21, -43, 0, -38)
  context.closePath()
  context.fillStyle = COLORS.brain
  context.fill()
  context.stroke()
  line(context, 2)
  context.beginPath()
  context.moveTo(0, -35)
  context.bezierCurveTo(-4, -16, 4, 4, 0, 31)
  context.stroke()
  line(context, 1.6, 'rgba(44, 33, 27, 0.62)')
  for (const side of [-1, 1]) {
    context.save()
    context.scale(side, 1)
    context.beginPath()
    context.moveTo(-8, -23)
    context.bezierCurveTo(-24, -31, -31, -19, -22, -10)
    context.bezierCurveTo(-14, -3, -26, 8, -23, 19)
    context.stroke()
    context.beginPath()
    context.moveTo(-13, -16)
    context.bezierCurveTo(-9, -8, -21, -4, -15, 5)
    context.bezierCurveTo(-10, 13, -18, 20, -12, 28)
    context.stroke()
    context.beginPath()
    context.moveTo(-29, -5)
    context.bezierCurveTo(-20, -1, -24, 14, -30, 11)
    context.stroke()
    context.beginPath()
    context.moveTo(11, -27)
    context.bezierCurveTo(23, -31, 28, -23, 20, -15)
    context.bezierCurveTo(14, -8, 25, 6, 20, 16)
    context.stroke()
    context.beginPath()
    context.moveTo(13, -18)
    context.bezierCurveTo(9, -8, 21, -4, 15, 4)
    context.bezierCurveTo(10, 13, 13, 23, 17, 26)
    context.stroke()
    context.restore()
  }
}

function drawHeart(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(-6, -30)
  context.bezierCurveTo(-9, -42, 0, -51, 8, -47)
  context.bezierCurveTo(14, -44, 13, -37, 10, -30)
  context.stroke()
  context.beginPath()
  context.moveTo(9, -29)
  context.bezierCurveTo(15, -43, 28, -43, 30, -32)
  context.stroke()
  context.beginPath()
  context.moveTo(0, -51)
  context.lineTo(5, -39)
  context.stroke()
  context.beginPath()
  context.moveTo(-6, -27)
  context.bezierCurveTo(-22, -39, -37, -23, -30, -6)
  context.bezierCurveTo(-25, 6, -24, 14, -18, 26)
  context.bezierCurveTo(-8, 44, 7, 45, 13, 36)
  context.bezierCurveTo(22, 25, 32, 10, 31, -3)
  context.bezierCurveTo(30, -16, 18, -28, 7, -26)
  context.bezierCurveTo(2, -25, -3, -24, -6, -27)
  context.closePath()
  context.fillStyle = COLORS.heart
  context.fill()
  context.stroke()
  context.save()
  context.strokeStyle = 'rgba(44, 33, 27, 0.32)'
  context.lineWidth = 1.3
  context.beginPath()
  context.moveTo(-15, -17)
  context.bezierCurveTo(-6, -26, 1, -16, -6, 0)
  context.bezierCurveTo(-11, 12, -4, 16, 2, 10)
  context.stroke()
  context.beginPath()
  context.moveTo(17, -10)
  context.bezierCurveTo(24, -4, 22, 9, 15, 16)
  context.stroke()
  context.restore()
}

function drawLung(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(-3, -42)
  context.lineTo(-3, -25)
  context.quadraticCurveTo(-14, -22, -18, -15)
  context.stroke()
  context.beginPath()
  context.moveTo(3, -42)
  context.lineTo(3, -25)
  context.quadraticCurveTo(14, -22, 18, -15)
  context.stroke()
  for (const side of [-1, 1]) {
    context.save()
    context.scale(side, 1)
    context.beginPath()
    context.moveTo(-8, -20)
    context.bezierCurveTo(-22, -27, -36, -17, -39, 2)
    context.bezierCurveTo(-42, 19, -31, 35, -14, 34)
    context.bezierCurveTo(-7, 33, -6, 21, -9, 7)
    context.bezierCurveTo(-11, -3, -8, -12, -8, -20)
    context.closePath()
    context.fillStyle = COLORS.lung
    context.fill()
    context.stroke()
    line(context, 1.35, 'rgba(44, 33, 27, 0.34)')
    context.beginPath()
    context.moveTo(-15, -15)
    context.bezierCurveTo(-26, -6, -28, 5, -21, 12)
    context.stroke()
    context.beginPath()
    context.moveTo(-14, -15)
    context.bezierCurveTo(-17, 0, -30, 13, -30, 24)
    context.stroke()
    context.beginPath()
    context.moveTo(-13, 9)
    context.bezierCurveTo(-19, 20, -13, 28, -18, 31)
    context.stroke()
    context.restore()
  }
}

function drawLiver(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(-36, -20)
  context.bezierCurveTo(-14, -36, 24, -30, 39, -9)
  context.bezierCurveTo(45, 10, 29, 30, 8, 33)
  context.bezierCurveTo(-15, 37, -34, 22, -36, 3)
  context.bezierCurveTo(-37, -6, -37, -13, -36, -20)
  context.closePath()
  context.fillStyle = COLORS.liver
  context.fill()
  context.stroke()
  context.save()
  context.strokeStyle = 'rgba(44, 33, 27, 0.32)'
  context.lineWidth = 1.3
  context.beginPath()
  context.moveTo(-28, -19)
  context.bezierCurveTo(-5, -13, 13, -9, 27, 5)
  context.stroke()
  context.beginPath()
  context.moveTo(-29, -1)
  context.bezierCurveTo(-12, 4, 7, 2, 25, 10)
  context.stroke()
  context.beginPath()
  context.moveTo(-4, -31)
  context.quadraticCurveTo(-2, -10, -8, 13)
  context.stroke()
  context.restore()
}

function drawGall(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(0, -37)
  context.bezierCurveTo(10, -34, 16, -24, 20, -11)
  context.bezierCurveTo(25, 3, 27, 14, 20, 23)
  context.bezierCurveTo(13, 32, 2, 33, -6, 27)
  context.bezierCurveTo(-17, 19, -25, 7, -23, -5)
  context.bezierCurveTo(-21, -18, -13, -31, 0, -37)
  context.closePath()
  context.fillStyle = COLORS.gall
  context.fill()
  context.stroke()
  line(context, 2.2)
  context.beginPath()
  context.moveTo(0, -37)
  context.bezierCurveTo(-2, -45, 8, -49, 15, -45)
  context.stroke()
  context.beginPath()
  context.moveTo(-2, -38)
  context.bezierCurveTo(-8, -44, -17, -42, -19, -36)
  context.stroke()
  context.save()
  context.strokeStyle = 'rgba(250, 242, 224, 0.28)'
  context.lineWidth = 1.8
  context.beginPath()
  context.ellipse(-6, 3, 10, 21, 0.25, 3.4, 5.8)
  context.stroke()
  context.restore()
}

function drawStomach(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(0, -41)
  context.bezierCurveTo(4, -41, 7, -36, 8, -29)
  context.bezierCurveTo(22, -30, 35, -20, 33, -7)
  context.bezierCurveTo(31, 8, 20, 21, 2, 24)
  context.bezierCurveTo(-15, 26, -30, 20, -35, 6)
  context.bezierCurveTo(-38, -4, -29, -13, -16, -14)
  context.bezierCurveTo(-6, -15, 2, -11, 4, -20)
  context.bezierCurveTo(5, -27, 0, -36, 0, -41)
  context.closePath()
  context.fillStyle = COLORS.stomach
  context.fill()
  context.stroke()
  context.save()
  context.clip()
  context.strokeStyle = 'rgba(44, 33, 27, 0.3)'
  context.lineWidth = 1.35
  context.beginPath()
  context.moveTo(-27, -2)
  context.bezierCurveTo(-10, 5, 3, 0, 15, 7)
  context.stroke()
  context.beginPath()
  context.moveTo(-29, 11)
  context.bezierCurveTo(-12, 17, 6, 12, 18, 15)
  context.stroke()
  context.beginPath()
  context.moveTo(-12, -10)
  context.bezierCurveTo(6, -5, 12, -13, 24, -11)
  context.stroke()
  context.restore()
}

function drawIntestine(context: CanvasRenderingContext2D) {
  const coils = [
    'M -27 -34 C -46 -19 -32 -3 -13 -13 C 5 -23 30 -23 27 -9 C 24 5 -4 1 -19 7 C -38 14 -29 30 -6 24 C 7 20 26 23 28 12',
    'M -27 28 C -22 39 10 44 22 33 C 31 24 20 14 7 19 C -7 25 -22 22 -27 17',
  ]
  for (const coil of coils) {
    const shape = new Path2D(coil)
    context.save()
    line(context, 12.5)
    context.stroke(shape)
    line(context, 8, COLORS.intestine)
    context.stroke(shape)
    context.restore()
  }
}

function drawKidney(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(10, -37)
  context.bezierCurveTo(-8, -41, -29, -24, -30, -2)
  context.bezierCurveTo(-31, 19, -13, 36, 7, 36)
  context.bezierCurveTo(24, 36, 36, 18, 29, 2)
  context.bezierCurveTo(24, -8, 17, -9, 18, -18)
  context.bezierCurveTo(19, -27, 24, -33, 10, -37)
  context.closePath()
  context.fillStyle = COLORS.kidney
  context.fill()
  context.stroke()
  line(context, 2.2)
  context.beginPath()
  context.moveTo(-20, -4)
  context.bezierCurveTo(-9, -17, 4, -13, 3, -3)
  context.bezierCurveTo(2, 8, -11, 15, -20, 11)
  context.stroke()
  context.save()
  context.strokeStyle = 'rgba(44, 33, 27, 0.3)'
  context.lineWidth = 1.3
  context.beginPath()
  context.moveTo(18, -23)
  context.quadraticCurveTo(7, -10, 19, 6)
  context.stroke()
  context.restore()
}

function drawBlood(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(0, -42)
  context.bezierCurveTo(-7, -29, -28, -9, -28, 7)
  context.bezierCurveTo(-28, 27, -12, 39, 0, 39)
  context.bezierCurveTo(13, 39, 28, 27, 28, 7)
  context.bezierCurveTo(28, -9, 7, -29, 0, -42)
  context.closePath()
  context.fillStyle = COLORS.blood
  context.fill()
  line(context, 2.4, 'rgba(89, 30, 28, 0.75)')
  context.stroke()
  for (const [x, y, radius] of [
    [-17, 19, 6.5],
    [7, 25, 6],
    [17, 8, 5],
  ]) {
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fillStyle = 'rgba(190, 94, 72, 0.9)'
    context.fill()
    context.strokeStyle = 'rgba(93, 31, 28, 0.55)'
    context.lineWidth = 1.2
    context.stroke()
    context.beginPath()
    context.arc(x - 1, y - 1, radius * 0.35, 0, Math.PI * 2)
    context.fillStyle = 'rgba(236, 176, 147, 0.66)'
    context.fill()
  }
  context.save()
  context.strokeStyle = 'rgba(255, 235, 213, 0.32)'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(-14, -12)
  context.quadraticCurveTo(-23, 2, -19, 13)
  context.stroke()
  context.restore()
}

function drawPus(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(-19, -25)
  context.bezierCurveTo(-4, -36, 16, -35, 27, -22)
  context.bezierCurveTo(37, -11, 32, 4, 36, 15)
  context.bezierCurveTo(41, 31, 20, 41, 5, 34)
  context.bezierCurveTo(-12, 45, -33, 31, -29, 15)
  context.bezierCurveTo(-35, 5, -32, -13, -19, -25)
  context.closePath()
  context.fillStyle = COLORS.pus
  context.fill()
  context.stroke()
  context.fillStyle = 'rgba(250, 236, 197, 0.65)'
  for (const [x, y, radius] of [
    [-13, 6, 5],
    [4, -12, 4],
    [10, 14, 6.5],
    [21, -1, 3.4],
  ]) {
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.fill()
    context.strokeStyle = 'rgba(44, 33, 27, 0.35)'
    context.lineWidth = 1.2
    context.stroke()
  }
}

function drawSweat(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  const drop = (x: number, y: number, scale: number) => {
    context.save()
    context.translate(x, y)
    context.scale(scale, scale)
    context.beginPath()
    context.moveTo(0, -42)
    context.bezierCurveTo(-10, -27, -25, -10, -24, 6)
    context.bezierCurveTo(-23, 24, -10, 34, 0, 34)
    context.bezierCurveTo(13, 34, 25, 22, 24, 5)
    context.bezierCurveTo(22, -11, 7, -29, 0, -42)
    context.closePath()
    context.fillStyle = COLORS.sweat
    context.fill()
    context.stroke()
    context.restore()
  }
  drop(13, 4, 0.87)
  drop(-18, 15, 0.5)
  drop(-11, -14, 0.33)
}

function drawTear(context: CanvasRenderingContext2D) {
  line(context, 2.4)
  context.beginPath()
  context.moveTo(-36, -27)
  context.quadraticCurveTo(-20, -38, -3, -29)
  context.quadraticCurveTo(-19, -21, -36, -27)
  context.closePath()
  context.fillStyle = 'rgba(250, 242, 227, 0.8)'
  context.fill()
  context.stroke()
  context.beginPath()
  context.moveTo(-24, -33)
  context.lineTo(-21, -43)
  context.stroke()
  context.beginPath()
  context.moveTo(0, -22)
  context.bezierCurveTo(-9, -10, -23, 1, -22, 15)
  context.bezierCurveTo(-21, 30, -10, 36, 1, 36)
  context.bezierCurveTo(13, 36, 25, 28, 23, 13)
  context.bezierCurveTo(20, -1, 8, -12, 0, -22)
  context.closePath()
  context.fillStyle = COLORS.tear
  context.fill()
  context.stroke()
  context.save()
  context.strokeStyle = 'rgba(255, 251, 236, 0.65)'
  context.lineWidth = 1.8
  context.beginPath()
  context.moveTo(-10, 4)
  context.quadraticCurveTo(-16, 13, -11, 23)
  context.stroke()
  context.restore()
}

/** 目标位置按顺时针从正上方开始排。 */
export const BODY_PARTS: BodyPartDef[] = [
  { id: 'hair', label: '发', home: [0, -288], draw: drawHair },
  { id: 'teeth', label: '齿', home: [0, -232], draw: drawTeeth },
  { id: 'tear', label: '泪', home: [-18, -246], draw: drawTear },
  { id: 'brain', label: '脑', home: [0, -262], draw: drawBrain },
  { id: 'skin', label: '皮', home: [-46, -130], draw: drawSkin },
  { id: 'flesh', label: '肉', home: [42, -118], draw: drawFlesh },
  { id: 'sweat', label: '汗', home: [-54, -48], draw: drawSweat },
  { id: 'sinew', label: '筋', home: [-34, 128], draw: drawSinew },
  { id: 'bone', label: '骨', home: [28, 164], draw: drawBone },
  { id: 'marrow', label: '髓', home: [-14, 176], draw: drawMarrow },
  { id: 'heart', label: '心', home: [2, -110], draw: drawHeart },
  { id: 'blood', label: '血', home: [20, -90], draw: drawBlood },
  { id: 'lung', label: '肺', home: [-12, -142], draw: drawLung },
  { id: 'liver', label: '肝', home: [-27, -50], draw: drawLiver },
  { id: 'gall', label: '胆', home: [-30, -28], draw: drawGall },
  { id: 'stomach', label: '胃', home: [22, -50], draw: drawStomach },
  { id: 'intestine', label: '肠', home: [0, 30], draw: drawIntestine },
  { id: 'kidney', label: '肾', home: [31, 35], draw: drawKidney },
  { id: 'pus', label: '脓', home: [30, 105], draw: drawPus },
]
