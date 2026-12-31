---
title: "Final Modal for $[framework]"
description: "Modals and dialogs for $[framework] that you style yourself. Focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code."
navigation: false
seo:
  title: "Modals made easy for $[developers]"
  description: "Modals and dialogs for $[framework] that you style yourself. Focus trap, scroll lock, stacking, transitions, swipe to close, and modals you open from code."
---

::u-page-hero
---
orientation: horizontal
ui:
  container: "lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:pt-32 lg:pb-0"
  title: "sm:text-6xl"
  description: "sm:text-lg/8"
---
#title
Modals made easy for $[developers]

#description
Focus, scroll lock, stacking, transitions, swiping to close and modals you open from code are taken care of. The look is up to you.

#links
  :::u-button
  ---
  class: "bg-(--ui-color-primary-700) px-5 py-2.5 font-bold text-white hover:bg-(--ui-color-primary-800) active:bg-(--ui-color-primary-800)"
  size: xl
  to: /get-started/guide/concepts
  ---
  Get Started
  :::

  :::u-button
  ---
  color: neutral
  size: xl
  to: https://github.com/hunterliu1003/final-modal
  variant: link
  ---
  Star on GitHub
  :::

#default
  :::div{class="flex flex-col gap-36"}
    ::::terminal
    ---
    content: npm install $[install]
    ---
    ::::

    ::::buy-me-a-coffee
    ::::
  :::
::

<!-- only vue -->
::u-page-section
---
ui:
  container: "py-0 sm:py-0 lg:py-0"
---
#default
  :::note
  This is `vue-final-modal` under its new name. [Moving to it](/get-started/guide/migration-guide) takes a change of the imports.
  :::
::
<!-- /only -->

::u-page-section
---
ui:
  title: "text-left lg:text-4xl"
  description: "text-left"
  body: "mt-8"
---
#title
What you can build with it

#description
Each one runs here, and comes with all of its code.

#body
  :::use-case-gallery{names="image-viewer floating-windows"}
  :::

  :::u-button
  ---
  color: neutral
  variant: outline
  size: lg
  trailing-icon: i-lucide-arrow-right
  to: /use-cases
  ---
  All use cases
  :::
::

::u-page-section
---
ui:
  container: "lg:pt-0"
  title: "text-left lg:text-4xl"
  description: "text-left"
  body: "mt-8"
---
#title
In your <!-- except web -->template<!-- /except --><!-- only web -->HTML<!-- /only -->, or from your code

#description
Both give you the same modal. What `center` and `card` look like [is up to you](/get-started/guide/styling#place-it).

#body
  :::div{class="grid gap-6 lg:grid-cols-2 *:my-0 *:min-w-0"}
<!-- include {site}/partials/hello.md -->
  :::
::

::u-page-section
---
ui:
  container: "lg:pt-0"
  title: "text-left lg:text-4xl"
  body: "mt-8"
---
#title
Powerful Features

#body
<!-- include shared/partials/features.md -->
::

<!-- only vue -->
<!-- include shared/partials/contribution.md -->
<!-- /only -->
