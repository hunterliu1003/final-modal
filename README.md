# Final Modal

Modals and dialogs that behave the same in Vue, React, Svelte, Solid, Angular and plain HTML. Focus, `Esc`, scroll lock, stacking, transitions, swiping to close and modals you open from code are taken care of. The markup and the look are yours.

<p align="center">
  <a href="https://vue.final-modal.org/use-cases/image-viewer"><picture><source media="(prefers-color-scheme: dark)" srcset="https://final-modal.org/clips/image-viewer-dark.webp"><img src="https://final-modal.org/clips/image-viewer-light.webp" width="49%" alt="A painting grows out of its thumbnail in a gallery"></picture></a>
  <a href="https://vue.final-modal.org/use-cases/floating-windows"><picture><source media="(prefers-color-scheme: dark)" srcset="https://final-modal.org/clips/floating-windows-dark.webp"><img src="https://final-modal.org/clips/floating-windows-light.webp" width="49%" alt="Two small windows over a wall of paintings that stays in use"></picture></a>
</p>

<p align="center">
  <a href="https://npmcharts.com/compare/vue-final-modal?minimal=true"><img src="https://badgen.net/npm/dm/vue-final-modal" alt="Downloads"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/vue-final-modal.svg?sanitize=true" alt="License"></a>
</p>

<p align="right">
  <a href="https://www.buymeacoffee.com/PL2qJIx" target="_blank" rel="noopener noreferrer">
    <img width="200" src="https://cdn.buymeacoffee.com/buttons/v2/default-green.png" alt="Buy Me A Coffee" />
  </a>
</p>

## Packages

| For | Package | Documentation | Try it |
| --- | --- | --- | --- |
| Vue 3, Nuxt | [`@final-modal/vue`](./packages/vue) | [vue.final-modal.org](https://vue.final-modal.org) | [StackBlitz](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/vue) |
| React, Next.js, Preact | [`@final-modal/react`](./packages/react) | [react.final-modal.org](https://react.final-modal.org) | [StackBlitz](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/react) |
| Svelte 5, SvelteKit | [`@final-modal/svelte`](./packages/svelte) | [svelte.final-modal.org](https://svelte.final-modal.org) | [StackBlitz](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/svelte) |
| Solid 2 | [`@final-modal/solid`](./packages/solid) | [solid.final-modal.org](https://solid.final-modal.org) | [StackBlitz](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/solid) |
| Angular 22 | [`@final-modal/angular`](./packages/angular) | [angular.final-modal.org](https://angular.final-modal.org) | [StackBlitz](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/angular) |
| Any other framework, or none | [`@final-modal/web`](./packages/web) | [web.final-modal.org](https://web.final-modal.org) | [StackBlitz](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/web) |

They are in beta. Install one with the tag `beta`:

```sh
npm install @final-modal/react@beta
```

[What each package can do](https://final-modal.org/guide/features) is in one table, and [several of them on one page](https://final-modal.org/guide/several-frameworks) know of each other.

## vue-final-modal

`@final-modal/vue` is `vue-final-modal` under its new name. [Moving to it](https://vue.final-modal.org/get-started/guide/migration-guide) takes a change of the imports. The old name keeps working: from 5.1 on, it passes everything on to the new one.

The documentation of each version stays online:

- [vue-final-modal@5.x for Vue 3](https://vue-final-modal.org/)
- [vue-final-modal@4.x for Vue 3](https://v4.vue-final-modal.org/)
- [vue-final-modal@3.x for Vue 3](https://v3.vue-final-modal.org/)
- [vue-final-modal@2.x for Vue 2](https://v2.vue-final-modal.org/)

## Also in this repository

| Package | Description |
| --- | --- |
| [`@final-modal/core`](./packages/core) | What the packages have in common, without a framework |
| [`@final-modal/scroll-lock`](./packages/scroll-lock) | The scroll lock behind `lockScroll` |
| [`vue-use-template`](./packages/vue-use-template) | Renders templates opened from anywhere, which `useModal()` of Vue is built on |
| [`vue-final-modal`](./packages/vue-final-modal), [`@hunterliu/scroll-lock`](./packages/hunterliu-scroll-lock) | The former names, which pass everything on |

## Contribution Guide

```bash
# Install the dependencies, which also builds every package
pnpm install

# Run Storybook, with the modals of every framework: http://localhost:6006/
pnpm storybook

# Run the one of a single framework (vue, react, svelte, solid, angular or web). With `--host 0.0.0.0`, a phone can open it as well
pnpm storybook react

# Check that every story opens
pnpm test:storybook

# Rebuild a package on change
pnpm --filter @final-modal/vue dev

# Run the docs of one framework, or of the `hub`: http://localhost:3000/
FM_SITE=react pnpm dev:docs

# Run the behavior tests of a framework
PLATFORM=vue pnpm --filter e2e run test

# Run them on the oldest version that its package supports, or on Preact (vue-3.3, react-18, preact-10, preact-11 or svelte-5.33)
PLATFORM=vue-3.3 pnpm --filter e2e run test
```

[RELEASING.md](./RELEASING.md) says how a version gets to npm.

## Contributors

Thank you to all the people who already contributed to Final Modal!

<a href="https://github.com/hunterliu1003/final-modal/graphs/contributors" aria-label="contributors">
  <img src="https://contrib.rocks/image?repo=hunterliu1003/final-modal" alt="contributors" />
</a>

Made with [contributors-img](https://contrib.rocks).

🚀 If you have any ideas for optimization of Final Modal, feel free to open [issues](https://github.com/hunterliu1003/final-modal/issues) or [pull requests](https://github.com/hunterliu1003/final-modal/pulls).
