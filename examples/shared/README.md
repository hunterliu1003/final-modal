# What the example apps share

`node scripts/sync-examples.mjs` copies these files into the example of each platform, because StackBlitz imports the folder of one example alone. Change them here, never in a copy.

- `public/art`: works of [The Metropolitan Museum of Art](https://www.metmuseum.org/about-the-met/policies-and-documents/open-access), public domain (CC0). `src/art.ts` tells which.
- `src/icons.css`: icons of [Lucide](https://lucide.dev) (ISC License), written by `scripts/example-icons.mjs`.
- `src/theme.css`: colors, type and controls. Its fonts are [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) and [Newsreader](https://github.com/productiontype/Newsreader) (both SIL Open Font License 1.1), which each example installs from [Fontsource](https://fontsource.org).
- `src/use-cases` and `src/basics`: the styles, data and framework-free parts of the examples. `src/lib` is for more than one of them. For custom elements, whose demos are a `demo.html` with its `demo.ts`, a `demo.ts` from here is called `data.ts`.
- `src/examples.ts` and `src/basics.ts`: what the start page of an example app lists.
