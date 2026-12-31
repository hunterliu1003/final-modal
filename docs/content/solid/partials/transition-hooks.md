Both also take an object, for classes with other names or an animation in JavaScript. The modal waits for what a hook returns, which can be a promise or an animation of GSAP or Motion. A hook that takes `done` calls that instead:

```tsx
import type { ModalTransition } from '@final-modal/solid'

const spring: ModalTransition = {
  onEnter: el => el.animate({ scale: [0.8, 1] }, { duration: 400, easing: 'cubic-bezier(.2, 1.6, .4, 1)' }).finished,
  onLeave: el => el.animate({ opacity: [1, 0] }, { duration: 150 }).finished,
}

<FinalModal open={open()} onOpenChange={setOpen} contentTransition={spring} />
```
