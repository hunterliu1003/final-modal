```tsx [src/Sheet.tsx]
import type { FinalModalProps } from '@final-modal/solid'
import { FinalModal } from '@final-modal/solid'

export function Sheet(props: FinalModalProps) {
  return <FinalModal contentTransition="vfm-slide-down" swipeToClose="down" {...props} />
}
```
