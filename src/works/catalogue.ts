export type WorkRoute =
  | 'twelve-links'
  | 'yihexiang'
  | 'kong'
  | 'feiwo'
  | 'wuchang'
  | 'wudewushi'
  | 'wushengwumie'
  | 'bujingguan'

export interface WorkEntry {
  route: WorkRoute
  index: string
  label: string
  blurb: string
}

export const WORKS: readonly WorkEntry[] = [
  {
    route: 'twelve-links',
    index: '01',
    label: '十二因缘',
    blurb: '一条环线串起从无明到老死的十二支：流转，还灭。',
  },
  {
    route: 'yihexiang',
    index: '02',
    label: '一合相',
    blurb: '一条不抬笔的线，从桌走到木纹、树、雨、光、手，又回到桌。',
  },
  {
    route: 'kong',
    index: '03',
    label: '一即一切',
    blurb: '一只杯子，八十四种条件，围成一张曼荼罗。',
  },
  {
    route: 'feiwo',
    index: '04',
    label: '非我',
    blurb: '一个安静的人形，呼吸着散成十九样身分，再合回来。',
  },
  {
    route: 'wuchang',
    index: '05',
    label: '无常观',
    blurb: '日月轮转，山河迁改；河边起屋、添丁、人老屋倒，又有新炊。',
  },
  {
    route: 'wudewushi',
    index: '06',
    label: '无得无失',
    blurb: '人心用虚线画了一个框，壶在内外成了得与失；圣人的框却是天下，壶从未出去。',
  },
  {
    route: 'wushengwumie',
    index: '07',
    label: '无生无灭',
    blurb: '树、材、桌、柴、饭、人、土，又到树；原版、重构、心眼三版，心眼版以一眼看物之变，生灭的名字都起在眼后。',
  },
  {
    route: 'bujingguan',
    index: '08',
    label: '不净观',
    blurb: '薄皮之下，三十二身分、流动与白骨；写意、写实两版，净相不取，不净相也不取。',
  },
]

export function isWorkRoute(value: string): value is WorkRoute {
  return WORKS.some((work) => work.route === value)
}
