import { onDrag } from '../../lib/drag'
import { reducedMotion } from '../../lib/motion'

export interface SheetStop {
  /** What a screen reader says for it, such as "Half height". */
  label: string
  /** Up to 1 it is a share of the screen, above that pixels. At `header`, only the header shows. */
  height: number | 'header'
}

export interface SheetPosition {
  /** How much of the sheet shows, in pixels. */
  height: number
  /** From 0, at the stop below the highest one, to 1, at the highest one. Always 0 for a sheet that leaves room beside it. */
  cover: number
}

export interface SheetOptions {
  panel: HTMLElement
  /** Shows at every stop. A mouse drags the sheet by it, a finger does it anywhere. */
  header: HTMLElement
  /** Scrolls once the sheet is up. */
  list: HTMLElement
  /** From the lowest to the highest one. */
  stops: SheetStop[]
  /** Called in every frame in which the sheet moves. */
  move: (position: SheetPosition) => void
  /** A drag has led to this stop. */
  settle: (stop: number) => void
  /** It was pulled down from the lowest stop. */
  close: () => void
}

/** How hard a spring pulls the sheet to its stop: it is there after about 300 ms. */
const PULL = 0.021
/** A release aims for where the speed takes the sheet in this time, in milliseconds. */
const REACH = 180
/** Faster than this, in pixels per millisecond, a release leads to a stop further on, never back. */
const FLICK = 0.35
/** No spring starts faster than this, or the sheet would shoot off the screen before it comes back. */
const TOP_SPEED = 2.5
/** The sheet gives way beyond its highest stop, but never by more than this. */
const GIVE = 90
/** In this time the speed of a list that glides on falls to a third, as on a phone. */
const GLIDE = 500

/** How far the sheet gives way to a pull beyond its highest stop, and the pull behind that. */
const give = (pull: number) => pull * GIVE / (pull + 2 * GIVE)
const pullBehind = (given: number) => 2 * GIVE * given / (GIVE - given)

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Moves a sheet between its stops, under a finger or a mouse and on its own. All speeds are in pixels per millisecond, upward. */
export function createSheet({ panel, header, list, stops, move, settle, close }: SheetOptions) {
  const dialog = panel.offsetParent as HTMLElement
  let heights: number[]
  let highest: number
  let spans: boolean

  let stop = 0
  let leaving = false
  let arrived: (() => void) | undefined

  let height = 0
  let velocity = 0
  let frame = 0
  let motion: 'drag' | 'glide' | undefined

  /** Of the drag: where the finger is, whether it can scroll the list, how high it has pulled the sheet, and how far the list is. */
  let fingerY = 0
  let scrolls = false
  let pulled = 0
  let scrolled = 0
  /** The press has stopped a list that was gliding: it is no click. */
  let caught = false

  function measure() {
    const margin = Number.parseFloat(getComputedStyle(panel).paddingBottom)
    highest = 0
    heights = stops.map(({ height }) => {
      const pixels = height === 'header' ? header.offsetHeight + margin : height > 1 ? height : height * dialog.clientHeight
      /** With large text, the header alone can be higher than the next stop, or than the screen. */
      highest = Math.min(Math.max(highest, pixels), dialog.clientHeight)
      return highest
    })
    spans = panel.offsetWidth === dialog.clientWidth
  }

  function show(next: number) {
    height = next
    /** In whole pixels of the screen, or all of the sheet is painted again in every frame. */
    panel.style.height = `${Math.round(height * devicePixelRatio) / devicePixelRatio}px`
    const below = heights.at(-2) ?? 0
    const cover = spans && highest > below ? Math.max(0, (height - below) / (highest - below)) : 0
    move({ height, cover })
  }

  function scrollTo(next: number) {
    scrolled = clamp(next, 0, list.scrollHeight - list.clientHeight)
    list.scrollTop = scrolled
  }

  /** Calls `step` in every frame, with the time since the last one, until it returns `false` or something else moves the sheet. */
  function animate(step: (time: number) => boolean) {
    cancelAnimationFrame(frame)
    let last = performance.now()
    frame = requestAnimationFrame(function next(now) {
      const time = Math.max(0, now - last)
      last = now
      if (step(time))
        frame = requestAnimationFrame(next)
    })
  }

  /** Takes the sheet to its stop, from where it is and with the speed it has, or a part of it. That of a list that glides on is not its own. */
  function spring(part = motion === 'glide' ? 0 : 1) {
    motion = undefined
    velocity = clamp(velocity * part, -TOP_SPEED, TOP_SPEED)
    animate((time) => {
      const target = leaving ? 0 : heights[stop]!
      const distance = height - target
      const push = velocity + PULL * distance
      const decay = Math.exp(-PULL * time)
      const left = (distance + push * time) * decay
      velocity = (velocity - PULL * push * time) * decay
      /** The last pixels at the edge of the screen are not worth a slow end. */
      const there = reducedMotion() || (leaving ? left < 4 : Math.abs(left) < 0.5 && Math.abs(velocity) < 0.02)
      show(there ? target : Math.max(0, target + left))
      if (there) {
        velocity = 0
        arrived?.()
        arrived = undefined
      }
      return !there
    })
  }

  /** Lets the list go on after a flick. When it comes to its end, the sheet takes a part of the speed. */
  function glide() {
    motion = 'glide'
    animate((time) => {
      const decay = Math.exp(-time / GLIDE)
      const next = scrolled + velocity * GLIDE * (1 - decay)
      velocity *= decay
      /** Something else may have scrolled the list, such as a page that shows a work in it. */
      if (Math.abs(velocity) < 0.02 || Math.abs(list.scrollTop - scrolled) > 1) {
        spring()
      }
      else {
        scrollTo(next)
        if (scrolled !== next)
          spring(0.4)
      }
      return motion === 'glide'
    })
  }

  /** Hands on what the finger moved: to the sheet until it is up, then to the list, and the rest pulls the sheet beyond its highest stop. */
  function pull(distance: number) {
    const next = pulled + distance
    let rest = distance
    if ((pulled - highest) * (next - highest) <= 0) {
      pulled = highest
      rest = next - highest
    }
    if (scrolls && pulled === highest) {
      const to = scrolled + rest
      scrollTo(to)
      rest = to - scrolled
    }
    pulled = Math.max(0, pulled + rest)
    show(pulled > highest ? highest + give(pulled - highest) : pulled)
  }

  function settleAt(target: number) {
    stop = heights.indexOf(target)
    settle(stop)
  }

  /** Takes the stop next to where the speed leads. Below the lowest one, that can be the edge of the screen. */
  function release() {
    if (scrolls && pulled === highest) {
      settleAt(highest)
      return glide()
    }
    const aim = height + velocity * REACH
    const all = height < heights[0]! ? [0, ...heights] : heights
    const ahead = all.filter(next => (next - height) * velocity > 0)
    const target = (Math.abs(velocity) > FLICK && ahead.length ? ahead : all)
      .reduce((best, next) => Math.abs(next - aim) < Math.abs(best - aim) ? next : best)
    if (target)
      settleAt(target)
    else
      close()
    spring()
  }

  const stopDrag = onDrag(panel, {
    start({ x, y, event }): boolean | void {
      /** The mouse selects text in the list, and has a wheel to scroll it. A finger that goes sideways moves something in there. */
      if (leaving || (event.pointerType === 'mouse' ? scrolls : Math.abs(x) > Math.abs(y)))
        return false
      cancelAnimationFrame(frame)
      motion = 'drag'
      pulled = height > highest ? highest + pullBehind(height - highest) : height
      scrolled = list.scrollTop
      fingerY = y
    },
    move({ y }) {
      /** A key has taken the sheet somewhere else meanwhile. */
      if (motion !== 'drag')
        return
      pull(fingerY - y)
      fingerY = y
    },
    end({ velocityY }, cancelled) {
      if (motion !== 'drag')
        return
      /** Beyond the highest stop the sheet has hardly moved, however fast the finger was. */
      velocity = cancelled || height > highest ? 0 : -velocityY
      release()
    },
  })

  const listeners = new AbortController()
  const { signal } = listeners
  panel.addEventListener('pointerdown', ({ target, isPrimary }) => {
    if (!isPrimary)
      return
    scrolls = list.contains(target as Node)
    caught = motion === 'glide'
    if (caught)
      spring()
  }, { signal })
  panel.addEventListener('click', event => caught && event.detail && event.stopPropagation(), { capture: true, signal })

  const observer = new ResizeObserver(() => {
    measure()
    if (motion !== 'drag')
      spring()
  })
  observer.observe(header)
  observer.observe(dialog)
  measure()

  return {
    /** Also takes back a sheet that is leaving. */
    open(at: number, done: () => void) {
      stop = at
      leaving = false
      arrived = done
      spring()
    },
    close(done: () => void) {
      leaving = true
      arrived = done
      spring()
    },
    moveTo(next: number) {
      /** What `settle` has told comes back here. */
      if (next === stop)
        return
      stop = next
      spring()
    },
    destroy() {
      cancelAnimationFrame(frame)
      stopDrag()
      listeners.abort()
      observer.disconnect()
    },
  }
}
