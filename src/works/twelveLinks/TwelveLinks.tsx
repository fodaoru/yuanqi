import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  flowOrder,
  links,
  modes,
  relationFor,
  type FlowMode,
} from './links'
import './TwelveLinks.css'

const VIEW = 900
const CENTER = VIEW / 2
const RADIUS = 346
const ORBIT_RADIUS = 412
const STEP = 360 / links.length
const RADIAN = Math.PI / 180
const EDGE_COUNT = links.length - 1
const LAST = links.length - 1
const STEP_DURATION = 3200
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1]
const CHEVRON_PATH = 'M -3.4 -4.6 L 2.6 0 L -3.4 4.6'

function pointAt(index: number, radius = RADIUS) {
  const angle = (-90 + index * STEP) * RADIAN
  return {
    x: CENTER + radius * Math.cos(angle),
    y: CENTER + radius * Math.sin(angle),
  }
}

function arcBetween(from: number, to: number) {
  const start = pointAt(from)
  const end = pointAt(to)
  return [
    `M ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
    `A ${RADIUS} ${RADIUS} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
  ].join(' ')
}

const nodePoints = links.map((_, index) => pointAt(index))
const arcs = links.map((_, index) => arcBetween(index, (index + 1) % links.length))
const chevrons = links.slice(0, EDGE_COUNT).map((_, index) => {
  const angle = (-90 + (index + 0.5) * STEP) * RADIAN
  return {
    x: CENTER + RADIUS * Math.cos(angle),
    y: CENTER + RADIUS * Math.sin(angle),
    rotation: (-90 + (index + 0.5) * STEP + 90).toFixed(2),
  }
})
const ticks = Array.from({ length: 60 }, (_, index) => {
  const angle = (-90 + index * 6) * RADIAN
  const major = index % 5 === 0
  const radius = ORBIT_RADIUS + (major ? 17 : 8)
  return {
    major,
    x1: CENTER + ORBIT_RADIUS * Math.cos(angle),
    y1: CENTER + ORBIT_RADIUS * Math.sin(angle),
    x2: CENTER + radius * Math.cos(angle),
    y2: CENTER + radius * Math.sin(angle),
  }
})

interface WheelProps {
  activeIndex: number
  mode: FlowMode
  reduceMotion: boolean
  onSelect: (index: number) => void
}

function Wheel({ activeIndex, mode, reduceMotion, onSelect }: WheelProps) {
  const copy = modes[mode]
  const activeEdge = activeIndex < EDGE_COUNT ? activeIndex : -1

  return (
    <div
      className="wheel"
      data-mode={mode}
      role="group"
      aria-label="十二因缘环形示意图，可点按任一支查看"
    >
      <svg
        className="wheel-lines"
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        aria-hidden="true"
      >
        <circle
          className="orbit"
          cx={CENTER}
          cy={CENTER}
          r={ORBIT_RADIUS}
        />
        <g className="ticks">
          {ticks.map((tick, index) => (
            <line
              key={index}
              className={tick.major ? 'tick tick--major' : 'tick'}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
            />
          ))}
        </g>

        {arcs.slice(0, EDGE_COUNT).map((arc, index) => {
          let state = ''
          if (index < activeIndex) {
            state = mode === 'arising' ? 'is-past' : 'is-ceased'
          } else if (index === activeEdge) {
            state = 'is-active'
          }

          return (
            <motion.path
              key={index}
              className={`edge-base ${state}`}
              d={arc}
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: 0.95,
                delay: reduceMotion ? 0 : 0.15 + index * 0.045,
                ease: EASE_OUT,
              }}
            />
          )
        })}

        <motion.path
          className="edge-continuity"
          d={arcs[EDGE_COUNT]}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: 0.8,
            delay: reduceMotion ? 0 : 1.05,
            ease: 'easeOut',
          }}
        />

        {activeEdge >= 0 && (
          <motion.path
            key={`${mode}-${activeEdge}`}
            className="edge-active"
            d={arcs[activeEdge]}
            initial={reduceMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: EASE_OUT }}
          />
        )}

        {chevrons.map((chevron, index) => {
          const isActive = index === activeEdge
          const isPast = index < activeIndex
          let opacity = 0.3
          if (isActive) opacity = 1
          else if (isPast) opacity = mode === 'arising' ? 0.72 : 0.1

          return (
            <path
              key={index}
              className="edge-chevron"
              d={CHEVRON_PATH}
              transform={`translate(${chevron.x.toFixed(2)} ${chevron.y.toFixed(2)}) rotate(${chevron.rotation})`}
              style={{
                opacity,
                color: isActive ? 'var(--accent)' : 'var(--ink)',
              }}
            />
          )
        })}
      </svg>

      <div className="hub">
        <motion.div
          key={mode}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <span className="hub-gate">{copy.gate}</span>
          <p className="hub-quote">
            {copy.quote[0]}
            <br />
            {copy.quote[1]}
          </p>
          <span className="hub-fruit">{copy.fruit}</span>
        </motion.div>
      </div>

      {links.map((link, index) => {
        const point = nodePoints[index]
        let state = ''
        if (index === activeIndex) state = 'is-active'
        else if (index === activeIndex + 1) state = 'is-next'
        else if (index < activeIndex) {
          state = mode === 'arising' ? 'is-traversed' : 'is-ceased'
        }

        return (
          <button
            key={link.id}
            type="button"
            className={`node ${state}`}
            style={{
              left: `${(point.x / VIEW) * 100}%`,
              top: `${(point.y / VIEW) * 100}%`,
            }}
            aria-label={`第 ${index + 1} 支：${link.name}`}
            aria-pressed={index === activeIndex}
            onClick={() => onSelect(index)}
          >
            <span className="node-label">{link.name}</span>
          </button>
        )
      })}
    </div>
  )
}

function ArrowIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={
          direction === 'left'
            ? 'M10.2 3.2 5.4 8l4.8 4.8'
            : 'M5.8 3.2 10.6 8l-4.8 4.8'
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5.4 3.3v9.4L12.7 8z" fill="currentColor" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M5.4 3.6v8.8M10.6 3.6v8.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function TwelveLinks() {
  const prefersReduced = useReducedMotion() === true
  const [mode, setMode] = useState<FlowMode>('arising')
  const [activeIndex, setActiveIndex] = useState(0)
  const [playing, setPlaying] = useState(() => {
    if (typeof window === 'undefined') return false
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (!playing || activeIndex === LAST) return

    const timer = window.setTimeout(() => {
      const nextIndex = activeIndex + 1
      setActiveIndex(nextIndex)
      if (nextIndex === LAST) setPlaying(false)
    }, STEP_DURATION)

    return () => window.clearTimeout(timer)
  }, [activeIndex, playing])

  const current = links[activeIndex]
  const relation = relationFor(activeIndex, mode)
  const progress = ((activeIndex + 1) / links.length) * 100
  const isLast = activeIndex === LAST
  const prevIndex = (activeIndex + links.length - 1) % links.length
  const nextIndex = (activeIndex + 1) % links.length
  const playLabel = playing ? '暂停' : isLast ? '重观' : '播放'
  const playAria = playing
    ? '暂停自动演示'
    : isLast
      ? '从头重观'
      : '自动播放'

  function chooseMode(nextMode: FlowMode) {
    if (nextMode === mode) return
    setMode(nextMode)
    setActiveIndex(0)
    setPlaying(!prefersReduced)
  }

  function chooseNode(index: number) {
    setActiveIndex(index)
    setPlaying(false)
  }

  function step(direction: -1 | 1) {
    setActiveIndex(
      (index) => (index + direction + links.length) % links.length,
    )
    setPlaying(false)
  }

  function togglePlaying() {
    if (playing) {
      setPlaying(false)
      return
    }
    if (isLast) setActiveIndex(0)
    setPlaying(true)
  }

  return (
    <div className="twelve">
      <section className="intro" aria-labelledby="twelve-title">
        <p className="eyebrow">
          <span className="eyebrow-rule" aria-hidden="true" />
          缘起 · 第一图
        </p>
        <h1 id="twelve-title">此有故彼有</h1>
        <p className="lede">
          十二支，环环相扣。从无明到老死，苦依因缘聚起；让因缘止息，苦也随之止息。
        </p>

        <div className="modes" role="group" aria-label="选择观法">
          {flowOrder.map((item, index) => {
            const itemCopy = modes[item]
            const active = item === mode
            return (
              <button
                key={item}
                type="button"
                className={`mode ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() => chooseMode(item)}
              >
                <span className="mode-top">
                  <span className="mode-label">{itemCopy.label}</span>
                  <span className="mode-index">0{index + 1}</span>
                </span>
                <span className="mode-caption">{itemCopy.caption}</span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="art">
        <div className="diagram-shell">
          <Wheel
            activeIndex={activeIndex}
            mode={mode}
            reduceMotion={prefersReduced}
            onSelect={chooseNode}
          />

          <div className="diagram-meta">
            <div className="diagram-legend">
              <span>
                <i className="legend-swatch legend-swatch--solid" aria-hidden="true" />
                实线 · 前后相缘
              </span>
              <span>
                <i className="legend-swatch legend-swatch--dotted" aria-hidden="true" />
                虚线 · 生死相续
              </span>
            </div>
            <p className="diagram-note">
              虚线只是相续的标记，并非说「老死」是「无明」的因。
            </p>
          </div>
        </div>
      </div>

      <section
        className="reading"
        aria-label="当前一支的释义"
        aria-live={playing ? 'off' : 'polite'}
      >
        <div className="reading-head">
          <span className="reading-kicker">现在观</span>
          <span className="reading-count">
            <strong>{String(activeIndex + 1).padStart(2, '0')}</strong>
            <span> / {links.length}</span>
          </span>
        </div>
        <div className="reading-rule" aria-hidden="true">
          <span
            className="reading-progress"
            style={{ width: `${progress}%` }}
          />
        </div>

        <motion.div
          key={`${mode}-${activeIndex}`}
          className="reading-body"
          initial={prefersReduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <div className="reading-name">
            <h2>{current.name}</h2>
            <span className="reading-pinyin" lang="en">
              {current.pinyin}
            </span>
          </div>
          <div className="reading-text">
            <p className="relation">{relation}</p>
            <p className="gloss">{current.gloss}</p>
          </div>
        </motion.div>

        <div className="reading-controls">
          <button
            type="button"
            className="ctrl-button"
            aria-label={`上一支：${links[prevIndex].name}`}
            onClick={() => step(-1)}
          >
            <ArrowIcon direction="left" />
          </button>
          <button
            type="button"
            className="play-button"
            aria-label={playAria}
            onClick={togglePlaying}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            <span>{playLabel}</span>
          </button>
          <button
            type="button"
            className="ctrl-button"
            aria-label={`下一支：${links[nextIndex].name}`}
            onClick={() => step(1)}
          >
            <ArrowIcon direction="right" />
          </button>
          <span className="control-hint">点按圆环上任一支，可停下细看</span>
        </div>
      </section>
    </div>
  )
}
