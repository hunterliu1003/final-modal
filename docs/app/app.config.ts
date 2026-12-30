export default defineAppConfig({
  socials: {
    x: 'https://x.com/hunterliu1003',
  },
  github: {
    url: 'https://github.com/hunterliu1003/final-modal',
    branch: 'master',
    rootDir: 'docs',
  },
  ui: {
    colors: {
      primary: 'emerald',
      neutral: 'stone',
    },
    prose: {
      callout: {
        variants: {
          color: {
            info: { base: 'text-info-800' },
            warning: { base: 'text-warning-800 [&_code]:text-warning-800' },
          },
        },
      },
      codeIcon: {
        astro: 'i-simple-icons-astro',
      },
      codeTree: {
        slots: {
          content: 'max-lg:max-h-112',
        },
      },
    },
  },
})
