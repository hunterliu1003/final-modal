import type { Booking } from './booking'
import { createMemo, createSignal, For, Show } from 'solid-js'
import { artImage } from '../../art'
import { formatDay, formatPrice } from './booking'
import { BookingDialog } from './BookingDialog'
import { directions, formatOpening, openingOn, openings, rates, visitDays, work } from './demo'
import './demo.css'

export default function Demo() {
  const [now, setNow] = createSignal(new Date())
  const today = () => openingOn(now())
  const days = createMemo(() => visitDays(now()))

  const [open, setOpen] = createSignal(false)
  const [kept, setKept] = createSignal(false)
  const [visit, setVisit] = createSignal<Booking>()

  function book() {
    /** The page may have been open since yesterday. */
    setNow(new Date())
    setOpen(true)
  }

  return (
    <>
      <div class="visit">
        <header class="visit__bar">
          <span class="visit__name">Atrium</span>
          <span class="muted">{`Today: ${formatOpening(today())}`}</span>
        </header>
        <main>
          <figure>
            <img class="visit__picture" src={artImage(work.slug, 1400)} style={{ background: work.color }} alt="Harvesters cut the wheat and eat lunch under a tree, with hills and a bay behind them" />
            <figcaption class="visit__label">
              <span class="work-title">{work.title}</span>
              <span>{`${work.artist}, ${work.date}`}</span>
              <span>{work.room}</span>
            </figcaption>
          </figure>

          <div class="visit__body">
            <section class="visit__intro">
              <h1>Plan your visit</h1>
              <p>
                <Show when={visit()} fallback="Come in at the time you pick, and stay until we close.">
                  {visit => `We expect you on ${formatDay(visit().day)} at ${visit().time}.`}
                </Show>
              </p>
              <button type="button" class="button button--primary" onClick={book}>
                {kept() ? 'Continue booking' : 'Book tickets'}
              </button>
            </section>

            <section>
              <h2>Hours</h2>
              <dl class="visit__table">
                <For each={openings}>
                  {opening => (
                    <div aria-current={opening === today() ? 'date' : undefined}>
                      <dt>{opening.label}</dt>
                      <dd>{formatOpening(opening)}</dd>
                    </div>
                  )}
                </For>
              </dl>
            </section>

            <section>
              <h2>Getting here</h2>
              <dl class="visit__directions">
                <For each={directions}>
                  {direction => (
                    <>
                      <dt>{direction.label}</dt>
                      <dd>{direction.text}</dd>
                    </>
                  )}
                </For>
              </dl>
            </section>

            <section>
              <h2>Tickets</h2>
              <dl class="visit__table">
                <For each={rates}>
                  {rate => (
                    <div>
                      <dt>{rate.label}</dt>
                      <dd>{formatPrice(rate.price)}</dd>
                    </div>
                  )}
                </For>
              </dl>
            </section>
          </div>
        </main>
      </div>

      <BookingDialog
        open={open()}
        onOpenChange={setOpen}
        kept={kept()}
        onKeptChange={setKept}
        days={days()}
        rates={rates}
        work={work}
        onBooked={setVisit}
      />
    </>
  )
}
