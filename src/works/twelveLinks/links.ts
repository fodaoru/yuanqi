export type FlowMode = 'arising' | 'ceasing'

export interface LinkNode {
  id: string
  name: string
  pinyin: string
  gloss: string
}

export interface FlowModeCopy {
  label: string
  gate: string
  caption: string
  quote: [string, string]
  fruit: string
}

export const links: LinkNode[] = [
  {
    id: 'ignorance',
    name: '无明',
    pinyin: 'wú míng',
    gloss: '不能如实地看清缘起，是生死流转最初的迷惑。',
  },
  {
    id: 'formations',
    name: '行',
    pinyin: 'xíng',
    gloss: '以身、口、意的造作，留下牵引识的力量。',
  },
  {
    id: 'consciousness',
    name: '识',
    pinyin: 'shí',
    gloss: '了别与执取的心，随业力相续，于缘熟时受生。',
  },
  {
    id: 'name-and-form',
    name: '名色',
    pinyin: 'míng sè',
    gloss: '受、想、行、识的精神活动与色身，依识而渐次生起。',
  },
  {
    id: 'six-senses',
    name: '六入',
    pinyin: 'liù rù',
    gloss: '眼、耳、鼻、舌、身、意六根渐渐具足，成为接触外境的六个入口。',
  },
  {
    id: 'contact',
    name: '触',
    pinyin: 'chù',
    gloss: '根、境、识三者和合，心与外境相接。',
  },
  {
    id: 'feeling',
    name: '受',
    pinyin: 'shòu',
    gloss: '领纳境界，生起苦、乐、不苦不乐的感受。',
  },
  {
    id: 'craving',
    name: '爱',
    pinyin: 'ài',
    gloss: '对乐受生贪著，对苦受起拒斥，爱染由此增长。',
  },
  {
    id: 'clinging',
    name: '取',
    pinyin: 'qǔ',
    gloss: '爱著加深，执取不舍：欲取、见取、戒禁取、我语取。',
  },
  {
    id: 'becoming',
    name: '有',
    pinyin: 'yǒu',
    gloss: '由执取而造作，积集业力，成为感召后有之因。',
  },
  {
    id: 'birth',
    name: '生',
    pinyin: 'shēng',
    gloss: '业力成熟，于来世再度受生。',
  },
  {
    id: 'aging-and-death',
    name: '老死',
    pinyin: 'lǎo sǐ',
    gloss: '有生，便有老、病、死；忧悲苦恼随之而来。',
  },
]

export const flowOrder: FlowMode[] = ['arising', 'ceasing']

export const modes: Record<FlowMode, FlowModeCopy> = {
  arising: {
    label: '流转',
    gate: '流转门',
    caption: '观苦如何聚集',
    quote: ['此有故彼有', '此生故彼生'],
    fruit: '苦的聚集',
  },
  ceasing: {
    label: '还灭',
    gate: '还灭门',
    caption: '观苦如何止息',
    quote: ['此无故彼无', '此灭故彼灭'],
    fruit: '苦的止息',
  },
}

/**
 * 当前一支与其下一支的缘起句。
 * 最后两支以“纯大苦聚”的集、灭作结，避免把“老死”误当成“无明”的直接之因。
 */
export function relationFor(index: number, mode: FlowMode): string {
  const current = links[index]
  const next = links[index + 1]

  if (!next) {
    return mode === 'arising' ? '纯大苦聚集' : '纯大苦聚灭'
  }

  return mode === 'arising'
    ? `${current.name}缘${next.name}`
    : `${current.name}灭，则${next.name}灭`
}
