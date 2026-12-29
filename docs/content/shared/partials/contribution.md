::u-page-section
---
ui:
  title: "text-left lg:text-4xl"
---
#title
Contribution Guide

#default
:::div{class="w-full max-w-2xl"}
```bash [pnpm]
# Install packages, which also builds the libraries
pnpm install

# Run the docs of one framework: http://localhost:3000/
FM_SITE=react pnpm dev:docs

# Run the Storybook of one framework, or of all of them without its name: http://localhost:6006/
# With `--host 0.0.0.0`, a phone can open it as well
pnpm storybook react

# Check that every story opens
pnpm test:storybook

# Run the behavior tests of one platform
PLATFORM=react pnpm --filter e2e test
```
:::
::

::u-page-section
---
ui:
  title: "text-left lg:text-4xl"
  description: "text-left"
---
#title
Contributors

#description
Thank you to all the people who already contributed to Final Modal!

#default
:::div{class="flex flex-col items-start"}
::::contributors
::::

Made with [contributors-img](https://contrib.rocks).

🚀 If you have any ideas for optimization of Final Modal, feel free to open [issues](https://github.com/hunterliu1003/final-modal/issues) or [pull requests](https://github.com/hunterliu1003/final-modal/pulls).
:::
::
