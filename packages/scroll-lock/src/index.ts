const isClient = globalThis.window && typeof document !== "undefined";
const isIOS = getIsIOS();

function getIsIOS(): boolean {
  return (
    isClient &&
    !!globalThis.window?.navigator?.userAgent &&
    (/iP(?:ad|hone|od)/.test(globalThis.window.navigator.userAgent) ||
      // The new iPad Pro Gen3 does not identify itself as iPad, but as Macintosh.
      // https://github.com/vueuse/vueuse/issues/3577
      (globalThis.window?.navigator?.maxTouchPoints > 2 &&
        /iPad|Macintosh/.test(globalThis.window?.navigator.userAgent)))
  );
}

export type ScrollLockTarget =
  HTMLElement | SVGElement | Window | Document | null | undefined;

export interface LockScrollOptions {
  /**
   * Keep the room of the scrollbar that disappears, so the target's content does not shift:
   * an element keeps a stable `scrollbar-gutter` where the browser supports it, and otherwise
   * gets the width as padding on its scrollbar's side; the body gets it as `padding-right`.
   * Nothing is added when the gutter is already stable. Applied with the first lock and restored with the last unlock.
   */
  reserveScrollBarGap?: boolean;
}

export interface ReservedScrollBarGap {
  property: "scrollbar-gutter" | "padding-left" | "padding-right";
  original: string;
  value: string;
  width: number;
}

export interface LockState {
  count: number;
  originalOverflowX?: string;
  originalOverflowY?: string;
  reservedScrollBarGap?: ReservedScrollBarGap;
  stopTouchEventListener?: () => void;
  stopKeepingPlace?: () => void;
  stopWatchingStyle?: () => void;
}

interface HeldLock extends LockState {
  /** Kept with the lock, because another copy of this package may be the one to release it last. */
  restore: () => void;
}

interface LockRegistry {
  lockStateMap: WeakMap<HTMLElement | SVGElement, HeldLock>;
  lockedElementSet: Set<HTMLElement | SVGElement>;
}

function createRegistry(): LockRegistry {
  return { lockStateMap: new WeakMap(), lockedElementSet: new Set() };
}

const PAGE_REGISTRY = Symbol.for("final-modal.scroll-lock.v1");

/**
 * A page can load several copies of this package, for example through two frameworks. They count
 * the same locks, or the copy that unlocks last would restore the styles another one had set.
 */
function pageRegistry(): LockRegistry {
  const page = globalThis as { [PAGE_REGISTRY]?: LockRegistry };
  page[PAGE_REGISTRY] ??= createRegistry();
  return page[PAGE_REGISTRY];
}

/** Locks counted apart from every other instance and from the functions this package exports. */
export function createScrollLock() {
  return createScrollLockOn(createRegistry());
}

function createScrollLockOn(registry: LockRegistry) {
  const { lockStateMap, lockedElementSet } = registry;

  function lockScroll(
    target: ScrollLockTarget,
    options?: LockScrollOptions,
  ): LockState | undefined {
    if (!isBrowser()) return;

    const el = resolveTarget(target);
    if (!el) return;

    return applyLock(el, options, registry);
  }

  function unlockScroll(
    target: ScrollLockTarget,
    options?: {
      force?: boolean;
    },
  ): LockState | undefined {
    if (!isBrowser()) return;

    const force = options?.force ?? false;

    const el = resolveTarget(target);
    if (!el) return;

    const state = lockStateMap.get(el);
    if (!state) return;

    if (force) {
      state.restore();
      return {
        count: 0,
      };
    }

    state.count -= 1;

    if (state.count <= 0) state.restore();
    return state;
  }

  function isScrollLocked(target: ScrollLockTarget): boolean {
    if (!isBrowser()) return false;

    const el = resolveTarget(target);
    if (!el) return false;

    const state = lockStateMap.get(el);
    return !!state && state.count > 0;
  }

  function clearAllScrollLocks(): void {
    if (!isBrowser()) return;

    // Use lockedElements (Set) to safely iterate through all previously locked elements
    for (const el of lockedElementSet) lockStateMap.get(el)?.restore();

    lockedElementSet.clear();
  }

  return {
    lockStateMap,
    lockedElementSet,
    lockScroll,
    unlockScroll,
    isScrollLocked,
    clearAllScrollLocks,
  };
}

export const {
  lockStateMap,
  lockedElementSet,
  lockScroll,
  unlockScroll,
  isScrollLocked,
  clearAllScrollLocks,
} = createScrollLockOn(pageRegistry());

/** On an element while it is locked, with the styles that are its own. */
const MARK = "data-scroll-lock";

/**
 * Unlocks the copy of a locked element, with which no lock is held. Turbo Drive makes one of `<body>`, for the way back.
 * Locking the copy and unlocking it again does the same.
 */
export function unlockCopy(target?: ScrollLockTarget): void {
  if (!isBrowser()) return;

  const el = resolveTarget(target);
  const styles = el?.getAttribute(MARK);
  if (!el || !styles || lockStateMap.has(el)) return;

  setStyles(el, JSON.parse(styles));
  el.removeAttribute(MARK);
}

function applyLock(
  el: HTMLElement | SVGElement,
  options: LockScrollOptions | undefined,
  registry: LockRegistry,
): LockState {
  let state = registry.lockStateMap.get(el);
  /** Isolated instances do not know of each other, and would take what another one has locked for a copy. */
  const marks = registry.lockStateMap === lockStateMap;

  if (!state) {
    if (marks) unlockCopy(el);
    const held: HeldLock = {
      count: 0,
      originalOverflowX: el.style.overflowX,
      originalOverflowY: el.style.overflowY,
      restore: () => restoreElement(el, held, registry),
    };
    state = held;

    if (isIOS) {
      state.stopTouchEventListener = listenTouches(el);
      if (isPage(el)) state.stopKeepingPlace = keepPlace();
    }
    state.stopWatchingStyle = watchStyle(el, state, marks);
    registry.lockStateMap.set(el, state);
    registry.lockedElementSet.add(el);
  }

  if (state.count === 0) {
    // The gap must be measured while the scrollbar is still there.
    const gap = options?.reserveScrollBarGap ? scrollBarGap(el) : 0;
    const width = gap && document.documentElement.offsetWidth;
    if (gap > 0) reserveScrollBarGap(el, state, gap);
    // Longhands, because restoring the shorthand would also drop an overflow-x or overflow-y set on its own.
    el.style.overflowX = "hidden";
    el.style.overflowY = "hidden";
    /** Chromium on macOS drops the stable gutter of a page together with a scrollbar that has a style of its own. Where the gutter stays, clientWidth leaves it out all the same. */
    if (
      isPage(el) &&
      gap > 0 &&
      !state.reservedScrollBarGap &&
      document.documentElement.offsetWidth > width
    )
      reservePadding(el, state, gap);
    if (marks) mark(el, state);
  }

  state.count += 1;

  return state;
}

function restoreElement(
  el: HTMLElement | SVGElement,
  state: LockState,
  registry: LockRegistry,
): void {
  if (isIOS) {
    state.stopTouchEventListener?.();
    state.stopKeepingPlace?.();
  }
  state.stopWatchingStyle?.();
  setStyles(el, ownStyles(state));
  if (registry.lockStateMap === lockStateMap) el.removeAttribute(MARK);

  registry.lockStateMap.delete(el);
  registry.lockedElementSet.delete(el);
}

function mark(el: HTMLElement | SVGElement, state: LockState): void {
  el.setAttribute(MARK, JSON.stringify(ownStyles(state)));
}

function ownStyles({
  originalOverflowX = "",
  originalOverflowY = "",
  reservedScrollBarGap: gap,
}: LockState): Record<string, string> {
  return {
    "overflow-x": originalOverflowX,
    "overflow-y": originalOverflowY,
    ...(gap && { [gap.property]: gap.original }),
  };
}

function setStyles(
  { style }: HTMLElement | SVGElement,
  styles: Record<string, string>,
): void {
  for (const [property, value] of Object.entries(styles))
    style.setProperty(property, value);
}

function reserveScrollBarGap(
  el: HTMLElement | SVGElement,
  state: LockState,
  gap: number,
): void {
  const page = isPage(el);
  /** The page's scrollbar belongs to the viewport, whose gutter is set on the root element. */
  const gutter = globalThis.window
    .getComputedStyle(page ? document.documentElement : el)
    .getPropertyValue("scrollbar-gutter");
  if (gutter.startsWith("stable")) return;

  if (!page && supportsStableGutter()) {
    reserve(el, state, "scrollbar-gutter", "stable", gap);
    return;
  }

  reservePadding(el, state, gap);
}

function reservePadding(
  el: HTMLElement | SVGElement,
  state: LockState,
  gap: number,
): void {
  /** A right-to-left element shows its scrollbar on the left. */
  const property =
    !isPage(el) && globalThis.window.getComputedStyle(el).direction === "rtl"
      ? "padding-left"
      : "padding-right";
  reserve(el, state, property, widenedPadding(el, property, gap), gap);
}

function reserve(
  el: HTMLElement | SVGElement,
  state: LockState,
  property: ReservedScrollBarGap["property"],
  value: string,
  width: number,
): void {
  state.reservedScrollBarGap = {
    property,
    original: el.style.getPropertyValue(property),
    value,
    width,
  };
  el.style.setProperty(property, value);
}

function widenedPadding(
  el: HTMLElement | SVGElement,
  property: "padding-left" | "padding-right",
  width: number,
): string {
  const padding =
    Number.parseFloat(
      globalThis.window.getComputedStyle(el).getPropertyValue(property),
    ) || 0;
  return `${padding + width}px`;
}

/**
 * A framework re-rendering the element's style binding writes over the lock. Its values
 * become the ones to give back, and the lock is applied again before the next paint.
 */
function watchStyle(
  el: HTMLElement | SVGElement,
  state: LockState,
  marks: boolean,
): () => void {
  const observer = new MutationObserver(() => {
    if (el.style.overflowX !== "hidden") {
      state.originalOverflowX = el.style.overflowX;
      el.style.overflowX = "hidden";
    }
    if (el.style.overflowY !== "hidden") {
      state.originalOverflowY = el.style.overflowY;
      el.style.overflowY = "hidden";
    }
    const gap = state.reservedScrollBarGap;
    /** Only a removed gap is put back: rewriting a value someone else wrote, such as another lock's padding, would have the two rewrite each other forever. */
    if (gap && !el.style.getPropertyValue(gap.property)) {
      gap.original = "";
      if (gap.property !== "scrollbar-gutter")
        gap.value = widenedPadding(el, gap.property, gap.width);
      el.style.setProperty(gap.property, gap.value);
    }
    if (marks) mark(el, state);
  });
  observer.observe(el, { attributes: true, attributeFilter: ["style"] });
  return () => observer.disconnect();
}

function supportsStableGutter(): boolean {
  return (
    typeof CSS !== "undefined" && CSS.supports("scrollbar-gutter", "stable")
  );
}

function scrollBarGap(el: HTMLElement | SVGElement): number {
  if (isPage(el)) {
    /** Chromium on macOS takes clientWidth from the last layout when the page styles its scrollbar: offsetWidth makes it compute a new one. */
    void document.documentElement.offsetWidth;
    return globalThis.window.innerWidth - document.documentElement.clientWidth;
  }
  if (!(el instanceof HTMLElement)) return 0;

  const style = globalThis.window.getComputedStyle(el);
  const borders =
    (Number.parseFloat(style.borderLeftWidth) || 0) +
    (Number.parseFloat(style.borderRightWidth) || 0);
  return el.offsetWidth - el.clientWidth - borders;
}

function resolveTarget(
  target: HTMLElement | SVGElement | Window | Document | null | undefined,
): HTMLElement | SVGElement | undefined {
  if (!target) return document.body;

  if (typeof Window !== "undefined" && target instanceof Window)
    return target.document.documentElement;

  if (typeof Document !== "undefined" && target instanceof Document)
    return target.documentElement;
  if (target instanceof HTMLElement || target instanceof SVGElement)
    return target;
  return undefined;
}

function isPage(el: Element): boolean {
  return el === document.body || el === document.documentElement;
}

function isBrowser(): boolean {
  return globalThis.window !== undefined && typeof document !== "undefined";
}

/**
 * iOS ignores `overflow: hidden` on the page, so touch scrolling is cancelled instead,
 * except inside an element below the locked one that can still scroll the way the finger moves.
 */
function listenTouches(el: HTMLElement | SVGElement): () => void {
  let start = { x: 0, y: 0 };
  let last = start;

  const onTouchStart = (event: Event) => {
    const { touches } = event as TouchEvent;
    const [first] = touches;
    if (touches.length === 1 && first)
      start = last = { x: first.clientX, y: first.clientY };
  };

  const onTouchMove = (event: Event) => {
    const { touches } = event as TouchEvent;
    const [first] = touches;
    // More than one touch is usually a gesture such as pinch to zoom.
    if (!first || touches.length > 1) return;
    const path = event.composedPath();
    if (isDragged(path[0])) return;
    /** Zoomed in, one finger looks around, also in what is not to scroll. */
    if ((globalThis.window.visualViewport?.scale ?? 1) > 1.01) return;

    const point = { x: first.clientX, y: first.clientY };
    /** The whole gesture picks the axis, so a jittery step cannot flip it. */
    const horizontal =
      Math.abs(point.x - start.x) > Math.abs(point.y - start.y);
    const axis = horizontal ? "x" : "y";
    /** The last step picks the direction, so a finger turning back is followed. */
    const delta = point[axis] - last[axis] || point[axis] - start[axis];
    last = point;
    if (canScroll(path, horizontal, delta, el)) return;

    event.preventDefault();
  };

  el.addEventListener("touchstart", onTouchStart, { passive: true });
  el.addEventListener("touchmove", onTouchMove, { passive: false });

  return () => {
    el.removeEventListener("touchstart", onTouchStart);
    el.removeEventListener("touchmove", onTouchMove);
  };
}

/** Safari moves the thumb of a slider and the ends of a selection with the finger only when nothing cancels that. */
function isDragged(target: EventTarget | undefined): boolean {
  if (!(target instanceof Element)) return false;
  if (target.matches('input[type="range"]')) return true;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement
  )
    return target.selectionStart !== target.selectionEnd;
  const selection = globalThis.window.getSelection();
  return (
    !!selection?.toString() && selection.getRangeAt(0).intersectsNode(target)
  );
}

/**
 * To show the field that is typed in, the keyboard of iOS scrolls the page, and leaves it there
 * when it goes. This takes the page back, unless something else has scrolled it meanwhile.
 */
function keepPlace(): () => void {
  const { window } = globalThis;
  const { visualViewport: viewport } = window;
  if (!viewport) return () => {};

  let released = false;
  /** Where the page was before the keyboard came. */
  let place: number | undefined;
  let last = window.scrollY;
  /**
   * How far the keyboard has moved what one sees of the page. In iOS 17 a part of a pixel can be left once it has gone.
   * While the app scrolls the page, Safari puts it above the page for a moment.
   */
  const shiftNow = () => Math.max(0, Math.floor(viewport.offsetTop));
  let shift = shiftNow();

  const onMove = () => {
    const { scrollY } = window;
    const before = shift;
    shift = shiftNow();
    if (scrollY !== last)
      place = shift && shift !== before ? (place ?? last) : undefined;
    last = scrollY;

    if (place !== undefined && !shift) {
      last = place;
      place = undefined;
      window.scrollTo({ top: last, behavior: "instant" });
    }
    if (released && place === undefined) stop();
  };

  viewport.addEventListener("resize", onMove);
  viewport.addEventListener("scroll", onMove);
  window.addEventListener("scroll", onMove, { passive: true });

  const stop = () => {
    viewport.removeEventListener("resize", onMove);
    viewport.removeEventListener("scroll", onMove);
    window.removeEventListener("scroll", onMove);
    window.removeEventListener("touchstart", stop);
  };

  return () => {
    /** The keyboard often goes after the lock. From the next touch on, the page is the user's. */
    released = true;
    if (place === undefined) stop();
    else window.addEventListener("touchstart", stop, { passive: true });
  };
}

/**
 * Whether an element on the event's path below the locked `root` can still scroll along the
 * axis of the gesture, in the direction the finger moves (positive is down or right).
 * The composed path reaches into shadow roots, which the retargeted `event.target` hides.
 */
function canScroll(
  path: EventTarget[],
  horizontal: boolean,
  delta: number,
  root: Element,
): boolean {
  for (const node of path) {
    if (node === root) return false;
    if (
      node instanceof Element &&
      (horizontal ? canScrollX(node, delta) : canScrollY(node, delta))
    )
      return true;
  }
  return false;
}

/** Scroll offsets are fractional on high-density screens, so less than a pixel from an edge counts as at it. */
const EDGE = 1;

function canScrollY(el: Element, delta: number): boolean {
  if (
    !isScrollable(
      globalThis.window.getComputedStyle(el).overflowY,
      el.scrollHeight,
      el.clientHeight,
    )
  )
    return false;
  return delta > 0
    ? el.scrollTop >= EDGE
    : delta < 0 && el.scrollTop + el.clientHeight <= el.scrollHeight - EDGE;
}

function canScrollX(el: Element, delta: number): boolean {
  const style = globalThis.window.getComputedStyle(el);
  if (!isScrollable(style.overflowX, el.scrollWidth, el.clientWidth))
    return false;
  /** A right-to-left scroller's scrollLeft runs from 0 at its right edge to negative values toward its left edge. */
  const fromLeft =
    style.direction === "rtl"
      ? el.scrollLeft + el.scrollWidth - el.clientWidth
      : el.scrollLeft;
  return delta > 0
    ? fromLeft >= EDGE
    : delta < 0 && fromLeft + el.clientWidth <= el.scrollWidth - EDGE;
}

function isScrollable(
  overflow: string,
  scrollSize: number,
  clientSize: number,
): boolean {
  return (
    (overflow === "auto" || overflow === "scroll") && scrollSize > clientSize
  );
}
