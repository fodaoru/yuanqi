/**
 * 一只茶盏的线稿几何，以 1000 × 1000 的设计坐标写出。
 * 第三图反复描摹同一只杯子：杯身接近正圆，圈足稍收，
 * 杯口是一个扁椭圆，左右略带一点手作的偏差。
 */
export const CUP_SILHOUETTE =
  'M 265 365 A 235 49 0 0 1 735 365 C 731 470 700 590 608 665 C 580 690 420 690 392 665 C 300 590 269 470 265 365 Z'

export const CUP_INNER =
  'M 305 382 A 195 33 0 0 1 695 382 A 195 33 0 0 1 305 382 Z'

export const CUP_RIM =
  'M 265 365 A 235 49 0 0 1 735 365 A 235 49 0 0 1 265 365 Z'

export const CUP_BODY =
  'M 265 365 C 269 470 300 590 392 665 C 420 690 580 690 608 665 C 700 590 731 470 735 365'

export const CUP_FOOT =
  'M 418 682 C 424 718 440 738 462 748 Q 500 757 538 748 C 560 738 576 718 582 682'

export const CUP_BASE = 'M 454 760 Q 500 772 546 760'

export const CUP_INNER_ARC = 'M 335 376 C 390 420 610 420 665 376'

export const CUP_STEAM = [
  'M 350 250 C 330 210 370 180 345 140',
  'M 500 230 C 470 180 530 155 505 105',
  'M 645 248 C 625 200 670 180 650 135',
]

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function smoothstep(edge0: number, edge1: number, value: number) {
  if (edge0 === edge1) return value < edge0 ? 0 : 1
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}
