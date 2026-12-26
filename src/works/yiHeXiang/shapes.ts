export interface Vec {
  x: number
  y: number
}

export const SAMPLE_COUNT = 280
const TAU = Math.PI * 2

const TABLE_PATH = `
M 500 302
C 650 302 790 304 872 309
Q 902 311 902 332
L 902 342
Q 902 356 886 359
L 822 365
C 827 490 832 620 838 742
Q 841 766 816 773
L 788 779
Q 760 784 755 760
L 724 398
Q 723 386 710 386
L 290 386
Q 277 386 276 398
L 245 760
Q 240 784 212 779
L 184 773
Q 159 766 162 742
C 172 620 175 490 178 365
L 114 359
Q 98 356 98 342
L 98 332
Q 98 311 128 309
C 210 304 350 302 500 302
Z
`

const TREE_PATH = `
M 498 152
C 560 136 616 162 644 210
C 720 192 784 242 782 310
C 834 334 846 412 806 458
C 808 500 774 532 730 534
C 706 552 672 560 642 544
C 632 588 600 628 596 684
C 592 732 604 782 622 806
C 634 824 616 842 585 836
L 500 820
C 470 836 434 830 424 808
C 438 774 450 726 444 680
C 438 622 414 584 396 550
C 366 566 318 552 294 528
C 242 528 208 494 200 450
C 168 412 176 340 228 300
C 230 238 284 202 346 208
C 380 172 444 148 498 152
Z
`

const RAIN_PATH = `
M 500 150
C 528 290 700 455 720 612
C 738 742 634 842 500 844
C 366 842 262 742 280 612
C 300 455 472 290 500 150
Z
`

const HAND_PATH = `
M 475 92
C 500 92 518 112 518 140
L 518 414
C 518 438 524 456 541 456
C 558 456 563 436 563 414
L 563 200
C 563 166 583 146 607 147
C 632 148 648 168 647 196
L 647 424
C 647 448 655 478 673 478
C 690 478 695 454 695 434
L 695 302
C 695 272 713 250 736 251
C 759 252 775 271 774 298
L 774 470
C 776 516 788 542 812 512
C 824 496 832 476 847 457
C 862 440 888 453 885 481
C 883 500 866 530 850 558
C 826 598 807 630 779 656
C 767 692 754 724 728 766
C 699 808 661 840 616 852
C 560 870 430 870 382 856
C 352 854 338 830 326 800
C 316 772 314 720 316 672
L 318 472
L 318 206
C 318 180 337 160 363 160
C 389 160 405 180 405 208
L 405 430
C 405 452 412 468 424 468
C 437 468 443 450 443 428
L 443 140
C 443 112 452 92 475 92
Z
`

function sampleSvgPath(d: string, count: number): Vec[] {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText =
    'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;'
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', d)
  svg.appendChild(path)
  document.body.appendChild(svg)

  const total = path.getTotalLength()
  const points: Vec[] = []
  for (let index = 0; index < count; index += 1) {
    const point = path.getPointAtLength((total * index) / count)
    points.push({ x: point.x, y: point.y })
  }

  svg.remove()
  return points
}

function resampleClosed(points: Vec[], count: number): Vec[] {
  const lengths: number[] = []
  let total = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]
    const next = points[(index + 1) % points.length]
    const length = Math.hypot(next.x - current.x, next.y - current.y)
    lengths.push(length)
    total += length
  }

  const out: Vec[] = []
  let segment = 0
  let travelled = 0
  for (let index = 0; index < count; index += 1) {
    const target = (total * index) / count
    while (
      segment < points.length - 1 &&
      travelled + lengths[segment] < target
    ) {
      travelled += lengths[segment]
      segment += 1
    }
    const start = points[segment]
    const end = points[(segment + 1) % points.length]
    const portion =
      lengths[segment] === 0 ? 0 : (target - travelled) / lengths[segment]
    out.push({
      x: start.x + (end.x - start.x) * portion,
      y: start.y + (end.y - start.y) * portion,
    })
  }
  return out
}

function normalize(points: Vec[], fit: number): Vec[] {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const point of points) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  }
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const scale = fit / Math.max(maxX - minX, maxY - minY)
  return points.map((point) => ({
    x: 500 + (point.x - centerX) * scale,
    y: 500 + (point.y - centerY) * scale,
  }))
}

function polarShape(radiusAt: (angle: number) => number): Vec[] {
  const points: Vec[] = []
  for (let index = 0; index < 360; index += 1) {
    const angle = -Math.PI / 2 + (index / 360) * TAU
    const radius = radiusAt(angle)
    points.push({
      x: 500 + Math.cos(angle) * radius,
      y: 500 + Math.sin(angle) * radius,
    })
  }
  return resampleClosed(points, SAMPLE_COUNT)
}

/**
 * 一条线的七次形态：桌 → 木纹 → 树 → 雨 → 光 → 手 → 桌。
 * 每个形态都以 500,500 为中心、顺时针排列，起点在顶部附近，
 * 这样同一条线在形态之间变形时不会跳位。
 */
let cachedShapes: Vec[][] | null = null

export function buildShapes(): Vec[][] {
  if (cachedShapes) return cachedShapes

  const table = normalize(
    sampleSvgPath(TABLE_PATH, SAMPLE_COUNT),
    900,
  )
  const grain = normalize(
    polarShape((angle) => {
      const r =
        250 *
        (1 +
          0.058 * Math.cos(2 * angle + 0.3) +
          0.034 * Math.sin(3 * angle - 0.7) +
          0.022 * Math.sin(6 * angle + 1.1) +
          0.01 * Math.sin(11 * angle - 0.4))
      return r
    }),
    680,
  )
  const tree = normalize(
    sampleSvgPath(TREE_PATH, SAMPLE_COUNT),
    760,
  )
  const rain = normalize(
    sampleSvgPath(RAIN_PATH, SAMPLE_COUNT),
    600,
  )
  const sun = normalize(
    polarShape(
      (angle) =>
        245 * (1 + 0.13 * Math.cos(12 * angle) + 0.02 * Math.cos(4 * angle)),
    ),
    630,
  )
  const hand = normalize(
    sampleSvgPath(HAND_PATH, SAMPLE_COUNT),
    760,
  )

  cachedShapes = [table, grain, tree, rain, sun, hand, table]
  return cachedShapes
}
