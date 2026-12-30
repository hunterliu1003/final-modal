# Vue Final Modal 5

The most powerful yet most light-weight modal library for Vue 3.

<p align="center"><a href="https://v5.vue-final-modal.org" target="_blank" rel="noopener noreferrer"><img src="https://v5.vue-final-modal.org/preview.png" alt="Vue Final Modal Logo"></a></p>

<p align="center">
  <a href="https://npmcharts.com/compare/vue-final-modal?minimal=true"><img src="https://badgen.net/npm/dm/vue-final-modal" alt="Downloads"></a>
  <a href="https://www.npmjs.com/package/vue-final-modal"><img src="https://img.shields.io/npm/l/vue-final-modal.svg?sanitize=true" alt="License"></a>
  <a href="https://v5.vue-final-modal.org"><img src="https://img.shields.io/github/deployments/hunterliu1003/final-modal/Production?label=vercel&logo=vercel" alt="Vercel Status"></a>
</p>
<p align="center">
  <a href="https://www.npmjs.com/package/vue-final-modal"><img src="https://badgen.net/npm/v/vue-final-modal/latest" alt="Version"></a>
</p>

<p align="right">
  <a href="https://www.buymeacoffee.com/PL2qJIx" target="_blank" rel="noopener noreferrer">
    <img width="200" src="https://cdn.buymeacoffee.com/buttons/v2/default-green.png" alt="Buy Me A Coffee" />
  </a>
</p>

## Playground

- [Stackblitz for Vue 3](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/vue3)
- [Stackblitz for Nuxt](https://stackblitz.com/github/hunterliu1003/final-modal/tree/master/examples/nuxt)

## Installation

```bash
npm install vue-final-modal
```

See the [setup guide](https://v5.vue-final-modal.org/get-started/guide/setup) for the plugin, the Nuxt module and loading it from a CDN.

## Packages

vue-final-modal is growing into a family of packages, one per framework. The `@final-modal/*` packages are not on npm yet.

| Package | Description |
| --- | --- |
| [@final-modal/vue](./packages/vue) | The modals for Vue 3 and Nuxt |
| [@final-modal/react](./packages/react) | The modals for React and Preact |
| [@final-modal/svelte](./packages/svelte) | The modals for Svelte 5 |
| [@final-modal/solid](./packages/solid) | The modals for Solid 2 |
| [@final-modal/angular](./packages/angular) | The modals for Angular |
| [@final-modal/web](./packages/web) | The modals as custom elements, for any framework or none |
| [@final-modal/core](./packages/core) | What they have in common, without a framework |
| [@final-modal/scroll-lock](./packages/scroll-lock) | The scroll lock behind `lockScroll` |
| [vue-final-modal](./packages/vue-final-modal) | Passes everything on to `@final-modal/vue` |
| [@hunterliu/scroll-lock](./packages/hunterliu-scroll-lock) | Passes everything on to `@final-modal/scroll-lock` |
| [vue-use-template](./packages/vue-use-template) | Renders templates opened from anywhere, which `useModal()` of Vue is built on |

## [Documentation](https://v5.vue-final-modal.org/)

Coming from 4.x? Check the [migration guide](https://v5.vue-final-modal.org/get-started/guide/migration-guide).

Looking for old version?

- [vue-final-modal@4.x for Vue 3](https://v4.vue-final-modal.org/)
- [vue-final-modal@3.x for Vue 3](https://v3.vue-final-modal.org/)
- [vue-final-modal@2.x for Vue 2](https://v2.vue-final-modal.org/)

## Contribution Guide

```bash [pnpm]
# Install the dependencies, which also builds every package
pnpm install

# Run Storybook, with the modals of every platform: http://localhost:6006/
pnpm storybook

# Run the one of a single platform (vue, react, svelte or web). With `--host 0.0.0.0`, a phone can open it as well
pnpm storybook react

# Check that every story opens
pnpm test:storybook

# Rebuild a package on change
pnpm --filter @final-modal/vue dev

# Run docs: http://localhost:3000/
pnpm dev:docs

# Run the behavior tests of a platform (vue, react, svelte, solid, angular or web)
PLATFORM=vue pnpm --filter e2e run test

# Run them on the oldest version that its package supports, or on Preact (vue-3.3, react-18, preact-10, preact-11 or svelte-5.33)
PLATFORM=vue-3.3 pnpm --filter e2e run test
```

## Contributors

Thank you to all the people who already contributed to `vue-final-modal`!

<a href="https://github.com/hunterliu1003/final-modal/graphs/contributors" aria-label="contributors">
  <img src="https://contrib.rocks/image?repo=hunterliu1003/final-modal" alt="contributors" />
</a>

Made with [contributors-img](https://contrib.rocks).

🚀 If you have any ideas for optimization of `vue-final-modal`, feel free to open [issues](https://github.com/hunterliu1003/final-modal/issues) or [pull requests](https://github.com/hunterliu1003/final-modal/pulls).
