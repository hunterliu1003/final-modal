### clickToClose

Close the modal by a click outside its content.

- Type: `boolean`
- Default: `true`

### escToClose

Close the modal by `Esc`, the escape key. With `false`, the key does not reach the modal below either.

- Type: `boolean`
- Default: `true`

### contentTransition

<!-- only vue -->
How the content enters and leaves: the name of a [CSS transition](/get-started/guide/styling#transitions), built in or your own, or the props of a [`<Transition>`](https://vuejs.org/api/built-in-components.html#transition). Without one, the content is there at once.

- Type: `'vfm-fade' | 'vfm-slide-down' | 'vfm-slide-up' | 'vfm-slide-right' | 'vfm-slide-left' | string | TransitionProps`
<!-- /only -->
<!-- only svelte -->
How the content enters and leaves: the name of a [CSS transition](/get-started/guide/styling#transitions), built in or your own, its options, or a function of [`svelte/transition`](https://svelte.dev/docs/svelte/svelte-transition). Without one, the content is there at once.

- Type: `ModalTransition | SvelteTransition`. The first is `'vfm-fade' | 'vfm-slide-down' | 'vfm-slide-up' | 'vfm-slide-right' | 'vfm-slide-left' | string | TransitionOptions`, the second a function that gets the element.
<!-- /only -->
<!-- except vue svelte -->
How the content enters and leaves: the name of a [CSS transition](/get-started/guide/styling#transitions), built in or your own, or its options. Without one, the content is there at once.

- Type: `ModalTransition`, which is `'vfm-fade' | 'vfm-slide-down' | 'vfm-slide-up' | 'vfm-slide-right' | 'vfm-slide-left' | string | TransitionOptions`
<!-- /except -->

### overlayTransition

The same for the overlay.

### hideOverlay

Do not render an overlay.

- Type: `boolean`
- Default: `false`

### overlayBehavior

Of the open modals with `auto`, only the topmost shows its overlay. One with `persist` always does.

- Type: `'auto' | 'persist'`
- Default: `'auto'`

### background

With `interactive`, clicks go through to the page behind the modal. For its keyboard and its scroll to work as well, set `focusTrap` and `lockScroll` to `false`.

- Type: `'interactive' | 'non-interactive'`
- Default: `'non-interactive'`

### focusTrap

The [options of focus-trap](https://github.com/focus-trap/focus-trap#trap-configuration-options), or `false` to leave the focus alone. Yours go over `{ allowOutsideClick: true, escapeDeactivates: false }`, which leave a click outside to `clickToClose`, and `Esc` to `escToClose`.

- Type: `false | FocusTrapOptions`
- Default: `{}`

### lockScroll

Lock the scroll of the page while the modal is open. A modal that is rendered in a scroll container locks that as well. On iOS, what scrolls inside the modal keeps scrolling by touch.

- Type: `boolean`
- Default: `true`

### reserveScrollBarGap

Keep the room of the scrollbar that a locked page loses, so that nothing moves.

- Type: `boolean`
- Default: `true`

### zIndexFn

Gives the z-index of the modal. `index` is its place among the open modals of the page.

- Type: `(context: { index: number }) => number | undefined`
- Default: `({ index }) => 1000 + 2 * index`

### swipeToClose

Close the modal by swiping it in this direction. The content follows the finger or the mouse, and closes when it is let go far enough out, or quickly. Otherwise it goes back to its place. What can scroll in the content scrolls first. [Your styles can follow it](/get-started/guide/styling#the-overlay). It moves with `transform`, so [put it in its place with something else](/get-started/guide/styling#transitions).

- Type: `'none' | 'up' | 'right' | 'down' | 'left'`
- Default: `'none'`

### threshold

How many pixels a swipe has to go before the content follows it.

- Type: `number`
- Default: `0`

### showSwipeBanner

Swipe from the banner only, rather than from the whole content. Without a banner of your own, that is a narrow bar at each side of the content. Turn it on when something in the content moves with the finger itself, such as a map or a field for a signature.

- Type: `boolean`
- Default: `false`

### preventNavigationGestures

Keep mobile Safari from going back or forward by a swipe from the edge of the screen.

- Type: `boolean`
- Default: `false`
