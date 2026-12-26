export type InkHue = 'green' | 'warm' | 'ink'

export interface FieldWord {
  text: string
  hue: InkHue
}

export interface FieldRing {
  /** 相对整体半径 R 的环半径 */
  radiusFactor: number
  /** 字号 = R * fontScale，并夹在 minFont 与 maxFont 之间 */
  fontScale: number
  minFont: number
  maxFont: number
  weight: number
  opacity: number
  angleJitter: number
  radiusJitter: number
  words: FieldWord[]
}

const word = (text: string, hue: InkHue): FieldWord => ({ text, hue })

/**
 * 一只杯子所依赖的「万法」。
 * 不是全部，但已经足够多、足够远，让观者一眼看到：
 * 没有一件东西，是只从它自己那边来的。
 */
export const FIELD_RINGS: FieldRing[] = [
  {
    radiusFactor: 0.42,
    fontScale: 0.052,
    minFont: 13,
    maxFont: 17,
    weight: 600,
    opacity: 0.96,
    angleJitter: 0.016,
    radiusJitter: 0.022,
    words: [
      word('土', 'green'),
      word('水', 'green'),
      word('火', 'warm'),
      word('风', 'green'),
      word('手', 'warm'),
      word('轮', 'warm'),
      word('釉', 'green'),
      word('柴', 'warm'),
      word('窑', 'warm'),
      word('工具', 'warm'),
      word('时间', 'ink'),
      word('心', 'ink'),
    ],
  },
  {
    radiusFactor: 0.69,
    fontScale: 0.039,
    minFont: 10,
    maxFont: 13.5,
    weight: 500,
    opacity: 0.88,
    angleJitter: 0.011,
    radiusJitter: 0.03,
    words: [
      word('高山', 'green'),
      word('河泥', 'green'),
      word('雨', 'green'),
      word('云', 'green'),
      word('日', 'warm'),
      word('月', 'ink'),
      word('星', 'ink'),
      word('林', 'green'),
      word('木', 'green'),
      word('矿石', 'green'),
      word('草灰', 'green'),
      word('匠人', 'warm'),
      word('师父', 'warm'),
      word('学徒', 'warm'),
      word('窑工', 'warm'),
      word('矿工', 'warm'),
      word('采泥', 'warm'),
      word('伐木', 'warm'),
      word('修路', 'warm'),
      word('司机', 'warm'),
      word('炉温', 'warm'),
      word('季节', 'green'),
      word('空气', 'green'),
      word('重力', 'ink'),
    ],
  },
  {
    radiusFactor: 0.93,
    fontScale: 0.031,
    minFont: 8.2,
    maxFont: 11.2,
    weight: 400,
    opacity: 0.8,
    angleJitter: 0.007,
    radiusJitter: 0.025,
    words: [
      word('大地', 'green'),
      word('海洋', 'green'),
      word('河流', 'green'),
      word('道路', 'warm'),
      word('车辙', 'warm'),
      word('船歌', 'warm'),
      word('集市', 'warm'),
      word('店铺', 'warm'),
      word('茶席', 'warm'),
      word('饭食', 'warm'),
      word('母亲', 'warm'),
      word('孩子', 'warm'),
      word('你', 'ink'),
      word('我', 'ink'),
      word('语言', 'ink'),
      word('名字', 'ink'),
      word('故事', 'ink'),
      word('记忆', 'ink'),
      word('习惯', 'ink'),
      word('文字', 'ink'),
      word('诗', 'ink'),
      word('歌', 'ink'),
      word('指纹', 'warm'),
      word('呼吸', 'green'),
      word('心跳', 'warm'),
      word('体温', 'warm'),
      word('目光', 'warm'),
      word('耐心', 'ink'),
      word('敬意', 'ink'),
      word('欢喜', 'warm'),
      word('离别', 'ink'),
      word('远方', 'ink'),
      word('早晨', 'green'),
      word('黄昏', 'warm'),
      word('屋里', 'warm'),
      word('窗外', 'green'),
      word('来客', 'warm'),
      word('邻居', 'warm'),
      word('旧友', 'warm'),
      word('书页', 'ink'),
      word('窗棂', 'warm'),
      word('灯', 'warm'),
      word('雨声', 'green'),
      word('夏日', 'warm'),
      word('冬夜', 'ink'),
      word('霜', 'green'),
      word('雪', 'green'),
      word('眠', 'ink'),
    ],
  },
]
