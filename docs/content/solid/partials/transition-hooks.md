Both also take an object, for classes with other names or an animation in JavaScript. The modal waits for the promise that a hook returns, or for `done()` when the hook takes it:

```tsx
const spring: ModalTransition = {
  onEnter: el => el.animate({ scale: [0.8, 1] }, { duration: 400, easing: 'cubic-bezier(.2, 1.6, .4, 1)' }).finished,
  onLeave: el => el.animate({ opacity: [1, 0] }, { duration: 150 }).finished,
}

<FinalModal open={open()} onOpenChange={setOpen} contentTransition={spring} />
```
