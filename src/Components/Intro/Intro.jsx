import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import ScrambleText from '../ScrambleText'
import './Intro.css'

const IS_MOBILE = window.matchMedia('(max-width: 768px)').matches

// Browsers expose no "hard refresh" flag. A hard reload re-downloads every script in full, while a
// normal reload only revalidates them (304: headers only, transferSize < encodedBodySize).
const isHardReload = () =>
  performance.getEntriesByType('navigation')[0]?.type === 'reload' &&
  performance.getEntriesByType('resource').some((r) => r.encodedBodySize > 0 && r.transferSize >= r.encodedBodySize)

const BOOT_MS = 3600
const BOOT_LINES = [
  'INITIALIZING NEURAL INTERFACE...',
  'DECRYPTING DATA STREAMS...',
  'SYNCHRONIZING PARALLEL REALITIES...',
  'TRANSMITTING QUANTUM SIGNALS...',
  'UNLOCKING DIGITAL DIMENSIONS...',
  "YOU'RE ABOUT TO ENTER THE FUTURE...",
]
const BOOT_NOTE =
  '// HANG TIGHT, EXPLORER. THE DATA TRANSFER IS IN PROGRESS. IT MIGHT TAKE A MOMENT, BUT THE JOURNEY AHEAD IS WORTH THE WAIT...'

// Menu items sit on the hero page: individual links on desktop, one hamburger on mobile.
const pageTarget = (cls) => (IS_MOBILE ? '.hamburger' : `.hero-menu .${cls}`)
const TOUR_STEPS = [
  { target: pageTarget('work'), title: 'WORK', body: 'Projects I have built, from AI tools to games. Open any one for the full write-up.' },
  { target: pageTarget('about'), title: 'ABOUT', body: 'Who I am, my experience and the skills I work with.' },
  { target: pageTarget('contact'), title: 'CONTACT', body: 'The quickest way to reach me.' },
  {
    target: '.ai-menu__option--jarvis, .ai-menu__option--jarvis-active',
    menu: true,
    title: 'JARVIS MODE',
    body: IS_MOBILE
      ? 'A voice version of my computer vision feature: hold the talk button and speak to ask about the site. Answers are read out loud.'
      : 'A computer vision feature: it uses your webcam to track your hand, so you can navigate the whole website with gestures. Everything runs in your browser.',
  },
  {
    target: '.ai-menu__option--chat, .ai-menu__option--chat-active',
    menu: true,
    title: 'ZAC.AI',
    body: 'A RAG-grounded chatbot: it answers from the content of this site, so you can ask it anything about me.',
  },
]

const CARD_W = 320
const RUN = 40    // straight part of the connector
const DIAG = 50   // length of the diagonal part (also its vertical drop)
const PAD = 8     // spotlight padding around the target

// Connector goes straight out of the highlight, then bends diagonally to the card.
// The card sits beside the target on whichever side fits; on narrow screens, below/above it.
function layout(r) {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const w = Math.min(CARD_W, vw - 24)
  const box = { l: r.left - PAD, t: r.top - PAD, r: r.right + PAD, b: r.bottom + PAD }
  const cx = (box.l + box.r) / 2
  const cy = (box.t + box.b) / 2
  const reach = RUN + DIAG
  const drop = cy < vh / 2 ? DIAG : -DIAG
  const side = (dir) => {
    const x0 = dir > 0 ? box.r : box.l
    const x2 = x0 + dir * reach
    const y2 = Math.max(110, Math.min(cy + drop, vh - 110))
    const card = { top: y2, width: w, transform: 'translateY(-50%)' }
    if (dir > 0) card.left = x2
    else card.right = vw - x2
    return { pts: [[x0, cy], [x0 + dir * RUN, cy], [x2, y2]], card }
  }
  if (box.r + reach + w + 12 <= vw) return side(1)
  if (box.l - reach - w - 12 >= 0) return side(-1)

  const below = box.b + RUN + DIAG + 200 < vh
  const vs = below ? 1 : -1
  const y0 = below ? box.b : box.t
  const x2 = cx + (cx > vw / 2 ? -DIAG : DIAG)
  const y2 = y0 + vs * reach
  const card = { left: Math.max(12, Math.min(x2 - w / 2, vw - w - 12)), width: w }
  if (below) card.top = y2
  else card.bottom = vh - y2
  return { pts: [[cx, y0], [cx, y0 + vs * RUN], [x2, y2]], card }
}

function Boot({ onDone }) {
  const [pct, setPct] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min((now - start) / BOOT_MS, 1)
      setPct(Math.round((t * t * (3 - 2 * t)) * 100)) // smoothstep: slow start and finish
      if (t < 1) raf = requestAnimationFrame(tick)
      else setTimeout(onDone, 450)
    }
    raf = requestAnimationFrame(tick)
    const skip = () => onDone()
    window.addEventListener('keydown', skip)
    window.addEventListener('pointerdown', skip)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('pointerdown', skip)
    }
  }, [onDone])

  const n = BOOT_LINES.length
  const current = Math.min(Math.floor((pct / 100) * n * 2.4), n * 3 - 1) // cycles ~2.4 laps
  const rows = [-3, -2, -1, 0, 1, 2, 3].map((o) => ({
    o,
    text: BOOT_LINES[(((current + o) % n) + n) % n],
  }))

  return (
    <motion.div
      className="boot"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      role="status"
      aria-label={`Loading ${pct}%`}
    >
      <ul className="boot__lines" aria-hidden="true">
        {rows.map(({ o, text }) => (
          <li
            key={`${current + o}`}
            className={o === 0 ? 'boot__line boot__line--on' : 'boot__line'}
            style={{ opacity: o === 0 ? 1 : 1 - Math.abs(o) * 0.28 }}
          >
            {`// ${text}`}
          </li>
        ))}
      </ul>
      <div className="boot__pct">( {pct}% )</div>
      <p className="boot__note" aria-hidden="true">
        <ScrambleText text={BOOT_NOTE} speed={16} />
      </p>
    </motion.div>
  )
}

function Tour({ onDone }) {
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null)
  const step = TOUR_STEPS[i]
  const last = i === TOUR_STEPS.length - 1

  useEffect(() => {
    document.body.classList.add('tour-active') // Hero reads this to park its cursor-following blob
    return () => document.body.classList.remove('tour-active')
  }, [])

  useEffect(() => {
    const measure = () => {
      const el = document.querySelector(step.target)
      setRect(el ? el.getBoundingClientRect() : null)
    }
    const popup = document.querySelector('.ai-menu__popup')
    const isOpen = popup?.classList.contains('ai-menu__popup--open')
    if (!!step.menu !== isOpen) document.querySelector('.ai-menu__btn')?.click()
    const settle = setTimeout(measure, step.menu ? 300 : 0)
    window.addEventListener('resize', measure)
    return () => {
      clearTimeout(settle)
      window.removeEventListener('resize', measure)
    }
  }, [step])

  useEffect(() => () => {
    if (document.querySelector('.ai-menu__popup--open')) document.querySelector('.ai-menu__btn')?.click()
  }, [])

  const next = () => (last ? onDone() : setI((v) => v + 1))

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onDone()
      else if (e.key === 'Enter' || e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') setI((v) => Math.max(v - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const pos = rect && layout(rect)

  return (
    <motion.div className="tour" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {rect && (
        <div
          className="tour__spot"
          style={{ left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 }}
        />
      )}
      {pos && (
        <svg className="tour__svg" key={`line-${i}`} aria-hidden="true">
          <circle className="tour__dot" cx={pos.pts[0][0]} cy={pos.pts[0][1]} r="3" />
          <path className="tour__line" pathLength="1" d={`M${pos.pts.map((p) => p.join(' ')).join(' L')}`} />
        </svg>
      )}
      <div
        className="tour__card"
        key={`card-${i}`}
        style={pos ? pos.card : { left: '50%', top: '40%', width: CARD_W, transform: 'translateX(-50%)' }}
        role="dialog"
        aria-label="Website tour"
      >
        <div className="tour__head">
          <span>{`// ${step.title}`}</span>
          <span>{`[${i + 1}/${TOUR_STEPS.length}]`}</span>
        </div>
        <p className="tour__body">
          <ScrambleText text={step.body} delay={900} speed={14} cursor={false} />
        </p>
        <div className="tour__actions">
          <button type="button" onClick={onDone}>SKIP</button>
          <button type="button" className="tour__next" onClick={next}>{last ? 'DONE' : 'NEXT >'}</button>
        </div>
      </div>
    </motion.div>
  )
}

export default function Intro() {
  const [phase, setPhase] = useState('boot')
  const [hardReload] = useState(isHardReload)

  useEffect(() => {
    document.body.style.overflow = phase === 'idle' ? '' : 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [phase])

  const endBoot = () => {
    const onHome = ['', '#', '#/'].includes(window.location.hash)
    setPhase(onHome && hardReload ? 'tour' : 'idle')
  }
  const endTour = () => {
    setPhase('idle')
  }

  return (
    <AnimatePresence>
      {phase === 'boot' && <Boot key="boot" onDone={endBoot} />}
      {phase === 'tour' && <Tour key="tour" onDone={endTour} />}
    </AnimatePresence>
  )
}
