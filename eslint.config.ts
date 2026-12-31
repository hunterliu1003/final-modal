import antfu from '@antfu/eslint-config'

export default antfu(
  {
    /** The pnpm rules would add settings such as shellEmulator and trustPolicy to pnpm-workspace.yaml, changing how pnpm runs scripts and resolves packages. */
    pnpm: false,
    svelte: {
      overrides: {
        /** As in the docs of Svelte. */
        'svelte/html-quotes': ['error', { prefer: 'double' }],
      },
    },
    ignores: [
      'packages/scroll-lock',
      /** MDC, not Markdown: the markdown rules would turn slot lines such as `#title` into headings. */
      'docs/content/**/*.md',
    ],
  },
  {
    rules: {
      'ts/consistent-type-definitions': 'off',
      /** A function that runs later may use what is defined further down. */
      'ts/no-use-before-define': ['error', { classes: false, functions: false, variables: false }],
      /** React shows the name of the function of a component in its errors. */
      'prefer-arrow-callback': ['error', { allowNamedFunctions: true }],
    },
  },
  {
    files: ['examples/react-next/src/**'],
    rules: {
      /** Next puts the value in the place of `process.env.NAME`, and a browser has no `node:process`. */
      'node/prefer-global/process': 'off',
    },
  },
  {
    files: ['examples/solid-ssr/src/App.tsx'],
    rules: {
      /** The order of the imports is the order of their styles. */
      'perfectionist/sort-imports': 'off',
    },
  },
  {
    files: ['examples/angular-ssr/src/server.ts'],
    rules: {
      /** It says where it listens. */
      'no-console': 'off',
    },
  },
  {
    files: ['scripts/**', 'e2e/**/*.mjs'],
    rules: {
      'antfu/no-top-level-await': 'off',
      'no-console': 'off',
      /** The root scripts have no Vitest setup; their tests run with node --test. */
      'test/no-import-node-test': 'off',
    },
  },
)
