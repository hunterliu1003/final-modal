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
    commandPalette: {
      slots: {
        itemLabel: 'max-sm:whitespace-normal',
      },
    },
    contentNavigation: {
      slots: {
        linkTitle: '[&&]:whitespace-normal wrap-anywhere',
      },
    },
    header: {
      slots: {
        left: 'min-w-0 lg:min-w-fit',
        /** A phone has no room for GitHub next to the name of the framework. The footer has it as well. */
        right: 'max-sm:[&>a[aria-label=GitHub]]:hidden',
      },
    },
    pageAside: {
      slots: {
        root: 'lg:pe-0',
      },
    },
    pageHeader: {
      slots: {
        title: 'wrap-anywhere',
      },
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
      code: {
        base: 'max-w-full wrap-break-word',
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
