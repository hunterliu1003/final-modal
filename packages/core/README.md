# @final-modal/core

What the modals of [Final Modal](https://final-modal.org) do, without a framework: opening and closing with events that can be stopped, stacking, focus, scroll lock, Esc, clicks outside, swipe to close, transitions, and modals opened from code.

You probably want the package for your framework, which comes with it:

| | |
| --- | --- |
| Vue | [`@final-modal/vue`](https://www.npmjs.com/package/@final-modal/vue) |
| React | [`@final-modal/react`](https://www.npmjs.com/package/@final-modal/react) |
| Svelte | [`@final-modal/svelte`](https://www.npmjs.com/package/@final-modal/svelte) |
| Solid | [`@final-modal/solid`](https://www.npmjs.com/package/@final-modal/solid) |
| Angular | [`@final-modal/angular`](https://www.npmjs.com/package/@final-modal/angular) |
| Custom elements, for any other framework or none | [`@final-modal/web`](https://www.npmjs.com/package/@final-modal/web) |

Install the core itself to write a package like those. It holds no elements and writes no classes: an adapter renders what `getModalView()` describes, hands over the elements, and tells the core when a change is in the DOM. The [React package](https://github.com/hunterliu1003/final-modal/tree/master/packages/react/src) is the shortest example.

Modals of different frameworks on one page share one stack, one scroll lock and one focus trap, as long as their packages use the same major version of this one.

## License

MIT
