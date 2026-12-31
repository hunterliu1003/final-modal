const transitions = ['vfm-fade', 'vfm-slide-up', 'vfm-slide-right', 'vfm-slide-down', 'vfm-slide-left'] as const

export const switches = ['clickToClose', 'escToClose', 'lockScroll', 'focusTrap', 'hideOverlay', 'showSwipeBanner'] as const

export const choices = {
  background: ['non-interactive', 'interactive'],
  overlayBehavior: ['auto', 'persist'],
  overlayTransition: transitions,
  contentTransition: transitions,
  swipeToClose: ['none', 'up', 'right', 'down', 'left'],
  threshold: [0, 20, 50, 100],
} as const

type Switches = Record<(typeof switches)[number], boolean>
type Choices = { -readonly [name in keyof typeof choices]: (typeof choices)[name][number] }

export const initial: Switches & Choices = {
  clickToClose: true,
  escToClose: true,
  lockScroll: true,
  focusTrap: true,
  hideOverlay: false,
  showSwipeBanner: false,
  background: 'non-interactive',
  overlayBehavior: 'auto',
  overlayTransition: 'vfm-fade',
  contentTransition: 'vfm-fade',
  swipeToClose: 'none',
  threshold: 0,
}
