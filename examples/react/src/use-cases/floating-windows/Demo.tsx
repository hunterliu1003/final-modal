import type { CSSProperties } from 'react'
import type { HungWork } from './demo'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { artImage, artwork } from '../../art'
import { describePlace, gapsBeside, hanging, kelvin, onWall, paints, showWork, tools, windows } from './demo'
import { FloatingWindow } from './FloatingWindow'
import { HungPicture } from './HungPicture'
import { NumberField } from './NumberField'
import './demo.css'

const firstSelected = hanging.find(({ slug }) => slug === 'cypresses')!

export default function Demo() {
  const [open, setOpen] = useState({ position: false, light: false, notes: false })

  const [works, setWorks] = useState(hanging)
  const [selected, setSelected] = useState(firstSelected.slug)
  const work = works.find(({ slug }) => slug === selected)!

  const [paint, setPaint] = useState(paints[0]!)
  const [brightness, setBrightness] = useState(150)
  const [warmth, setWarmth] = useState(35)
  const [notes, setNotes] = useState('Prints first, so people meet Hokusai before Van Gogh.\nPaper fades: ask for 50 lux on the three prints.')

  const wall = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState<false | 'held' | 'released'>(false)
  const [message, setMessage] = useState('')

  useLayoutEffect(() => showWork(wall.current!, firstSelected, 'instant'), [])

  function toggle(id: keyof typeof open, next = !open[id]) {
    setOpen(open => ({ ...open, [id]: next }))
  }

  function move(next: HungWork, held = false) {
    setWorks(works => works.map(hung => hung.slug === next.slug ? next : hung))
    setSelected(next.slug)
    setMoving(held ? 'held' : 'released')
  }

  function moveTo(x: number, y: number) {
    const next = onWall(work, x, y)
    move(next)
    showWork(wall.current!, next)
  }

  const comeToRest = useEffectEvent(() => {
    setMoving(false)
    setMessage(describePlace(work, works))
  })
  /** Each move starts the time anew. */
  useEffect(() => {
    if (moving !== 'released')
      return
    const rest = setTimeout(comeToRest, 1200)
    return () => clearTimeout(rest)
  }, [moving, works])

  return (
    <>
      <main className="plan">
        <header className="plan__bar">
          <span className="plan__name">Atrium</span>
          <h1>Hanging plan</h1>
          <span className="muted">Van Gogh and Japan, north wall</span>
          <span id="hint" className="plan__hint muted">Drag a work, or use the arrow keys</span>
        </header>

        <div className="plan__stage">
          <div
            ref={wall}
            className={moving === 'held' ? 'plan__wall plan__wall--dragging' : 'plan__wall'}
            style={{ '--paint': paint.color, '--paint-lit': paint.lit, '--lux': brightness, '--warmth': warmth } as CSSProperties}
          >
            <div className="plan__bench" />
            <div className="plan__rail" />
            {works.map(({ slug, x, y, width, height }) => (
              <div key={slug} className="plan__lamp" style={{ '--x': x, '--y': y, '--w': width, '--h': height } as CSSProperties} />
            ))}
            {moving && <div className="plan__eye-level" />}
            <ul>
              {works.map(hung => (
                <HungPicture
                  key={hung.slug}
                  work={hung}
                  selected={hung.slug === selected}
                  wall={wall}
                  onSelect={() => setSelected(hung.slug)}
                  onMove={move}
                />
              ))}
            </ul>
            {moving && gapsBeside(work, works).map(gap => (
              <div key={gap.side} className="plan__gap" style={{ '--x': gap.x, '--y': work.y, '--w': gap.width } as CSSProperties}>
                <span>{`${Math.round(gap.width)} cm`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="plan__tools" role="group" aria-label="Windows">
          {tools.map(({ id, title, icon }) => (
            <button key={id} type="button" tabIndex={0} className="button" aria-pressed={open[id]} onClick={() => toggle(id)}>
              <i className={`icon icon--${icon}`} />
              {title}
            </button>
          ))}
        </div>
        <p className="visually-hidden" role="status">{message}</p>
      </main>

      <FloatingWindow title="Position" open={open.position} onOpenChange={next => toggle('position', next)} {...windows.position}>
        <div className="position">
          <div className="position__work">
            <img src={artImage(selected)} alt="" />
            <div>
              <div className="work-title">{artwork(selected).title}</div>
              <div className="muted">{artwork(selected).size}</div>
            </div>
          </div>
          <div className="position__fields">
            <NumberField label="From the left" value={Math.round(work.x)} onEnter={x => moveTo(x, work.y)} />
            <NumberField label="Center height" value={Math.round(work.y)} onEnter={y => moveTo(work.x, y)} />
          </div>
        </div>
      </FloatingWindow>

      <FloatingWindow title="Light" open={open.light} onOpenChange={next => toggle('light', next)} {...windows.light}>
        <div className="light">
          <div className="light__sliders">
            <label>
              <span className="light__label">
                {'Brightness '}
                <span className="muted">{`${brightness} lux`}</span>
              </span>
              <input
                className="light__brightness"
                type="range"
                min="50"
                max="250"
                step="5"
                aria-label="Brightness"
                aria-valuetext={`${brightness} lux`}
                value={brightness}
                onChange={event => setBrightness(event.target.valueAsNumber)}
              />
            </label>
            <label>
              <span className="light__label">
                {'Warmth '}
                <span className="muted">{`${kelvin(warmth)} K`}</span>
              </span>
              <input
                className="light__warmth"
                type="range"
                min="0"
                max="100"
                aria-label="Warmth"
                aria-valuetext={`${kelvin(warmth)} K`}
                value={warmth}
                onChange={event => setWarmth(event.target.valueAsNumber)}
              />
            </label>
          </div>
          <div className="light__label">
            {'Wall color '}
            <span className="muted">{paint.name}</span>
          </div>
          <div className="light__paints" role="radiogroup" aria-label="Wall color">
            {paints.map(option => (
              <label key={option.name} style={{ background: option.color }}>
                <input type="radio" name="paint" aria-label={option.name} checked={option === paint} onChange={() => setPaint(option)} />
              </label>
            ))}
          </div>
        </div>
      </FloatingWindow>

      <FloatingWindow title="Notes" open={open.notes} onOpenChange={next => toggle('notes', next)} {...windows.notes}>
        <textarea className="notes" aria-label="Notes" value={notes} onChange={event => setNotes(event.target.value)} />
      </FloatingWindow>
    </>
  )
}
