import type { Booking } from './booking'
import { Fragment, useState } from 'react'
import { artImage } from '../../art'
import { formatDay, formatPrice } from './booking'
import { BookingDialog } from './BookingDialog'
import { directions, formatOpening, openingOn, openings, rates, visitDays, work } from './demo'
import './demo.css'

export default function Demo() {
  const [now, setNow] = useState(() => new Date())
  const [open, setOpen] = useState(false)
  const [kept, setKept] = useState(false)
  const [visit, setVisit] = useState<Booking>()
  const today = openingOn(now)

  function book() {
    /** The page may have been open since yesterday. */
    setNow(new Date())
    setOpen(true)
  }

  return (
    <div className="visit">
      <header className="visit__bar">
        <span className="visit__name">Atrium</span>
        <span className="muted">{`Today: ${formatOpening(today)}`}</span>
      </header>
      <main>
        <figure>
          <img className="visit__picture" src={artImage(work.slug, 1400)} style={{ background: work.color }} alt="Harvesters cut the wheat and eat lunch under a tree, with hills and a bay behind them" />
          <figcaption className="visit__label">
            <span className="work-title">{work.title}</span>
            <span>{`${work.artist}, ${work.date}`}</span>
            <span>{work.room}</span>
          </figcaption>
        </figure>

        <div className="visit__body">
          <section className="visit__intro">
            <h1>Plan your visit</h1>
            <p>{visit ? `We expect you on ${formatDay(visit.day)} at ${visit.time}.` : 'Come in at the time you pick, and stay until we close.'}</p>
            <button type="button" className="button button--primary" onClick={book}>
              {kept ? 'Continue booking' : 'Book tickets'}
            </button>
          </section>

          <section>
            <h2>Hours</h2>
            <dl className="visit__table">
              {openings.map(opening => (
                <div key={opening.label} aria-current={opening === today ? 'date' : undefined}>
                  <dt>{opening.label}</dt>
                  <dd>{formatOpening(opening)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h2>Getting here</h2>
            <dl className="visit__directions">
              {directions.map(({ label, text }) => (
                <Fragment key={label}>
                  <dt>{label}</dt>
                  <dd>{text}</dd>
                </Fragment>
              ))}
            </dl>
          </section>

          <section>
            <h2>Tickets</h2>
            <dl className="visit__table">
              {rates.map(({ id, label, price }) => (
                <div key={id}>
                  <dt>{label}</dt>
                  <dd>{formatPrice(price)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </main>

      <BookingDialog
        open={open}
        onOpenChange={setOpen}
        kept={kept}
        onKeptChange={setKept}
        days={visitDays(now)}
        rates={rates}
        work={work}
        onBooked={setVisit}
      />
    </div>
  )
}
