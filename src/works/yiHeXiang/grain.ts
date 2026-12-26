export interface GrainStroke {
  xs: Float32Array
  ys: Float32Array
  alpha: number
  width: number
  closed: boolean
}

interface Knot {
  x: number
  y: number
  radius: number
}

const TAU = Math.PI * 2

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function buildKnotLoops(knot: Knot, rng: () => number): GrainStroke[] {
  const loops: GrainStroke[] = []
  for (let ring = 0; ring < 3; ring += 1) {
    const rx = knot.radius * (0.46 + ring * 0.3)
    const ry = rx * 0.58
    const count = 38
    const xs = new Float32Array(count)
    const ys = new Float32Array(count)
    const wobblePhase = rng() * TAU
    for (let index = 0; index < count; index += 1) {
      const angle = -Math.PI / 2 + (index / count) * TAU
      const wobble =
        1 +
        0.07 * Math.sin(3 * angle + wobblePhase) +
        0.035 * Math.sin(7 * angle - wobblePhase)
      xs[index] = knot.x + Math.cos(angle) * rx * wobble
      ys[index] = knot.y + Math.sin(angle) * ry * wobble
    }
    loops.push({
      xs,
      ys,
      alpha: 0.085 + rng() * 0.04,
      width: 0.75 + rng() * 0.3,
      closed: true,
    })
  }
  return loops
}

/**
 * 生成铺满舞台的木纹场：一组横向缓波、两处树节与围绕树节的闭合纹。
 * 这些线不携带文字、也不是网络图的边；它们只是让整张画面成为同一片纹理。
 */
export function buildGrainField(width: number, height: number): GrainStroke[] {
  const rng = mulberry32(0x51f15e)
  const strokes: GrainStroke[] = []

  const knots: Knot[] = [
    {
      x: width * (0.76 + (rng() - 0.5) * 0.04),
      y: height * (0.32 + (rng() - 0.5) * 0.04),
      radius: clamp(height * 0.043, 16, 38),
    },
    {
      x: width * (0.22 + (rng() - 0.5) * 0.05),
      y: height * (0.68 + (rng() - 0.5) * 0.04),
      radius: clamp(height * 0.03, 12, 28),
    },
  ]

  const lineCount = clamp(Math.round(height / 16.5), 28, 62)
  const samples = clamp(Math.round(width / 18), 30, 100)

  for (let line = 0; line < lineCount; line += 1) {
    const xs = new Float32Array(samples)
    const ys = new Float32Array(samples)
    const baseY = -height * 0.03 + (height * 1.06 * line) / (lineCount - 1)
    const cyclesA = 0.55 + rng() * 1.05
    const cyclesB = 2.2 + rng() * 4
    const phaseA = rng() * TAU
    const phaseB = rng() * TAU
    const amplitudeA = height * (0.009 + rng() * 0.017)
    const amplitudeB = height * (0.0012 + rng() * 0.0035)

    for (let sample = 0; sample < samples; sample += 1) {
      const u = sample / (samples - 1)
      const x = -width * 0.04 + u * width * 1.08
      let y =
        baseY +
        amplitudeA * Math.sin(TAU * cyclesA * u + phaseA) +
        amplitudeB * Math.sin(TAU * cyclesB * u + phaseB)

      for (const knot of knots) {
        const dx = x - knot.x
        const dy = baseY - knot.y
        const sigmaX = knot.radius * 3.4
        const sigmaY = knot.radius * 1.5
        const push =
          knot.radius *
          1.18 *
          Math.exp(-(dx * dx) / (2 * sigmaX * sigmaX)) *
          Math.exp(-(dy * dy) / (2 * sigmaY * sigmaY))
        if (dy !== 0) y += Math.sign(dy) * push
      }

      xs[sample] = x
      ys[sample] = y
    }

    strokes.push({
      xs,
      ys,
      alpha: 0.07 + rng() * 0.1 + (line % 7 === 0 ? 0.025 : 0),
      width: 0.65 + rng() * 0.55,
      closed: false,
    })
  }

  for (const knot of knots) {
    strokes.push(...buildKnotLoops(knot, rng))
  }

  return strokes
}
