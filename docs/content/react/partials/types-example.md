```tsx [src/Sheet.tsx]
import type { FinalModalProps } from '@final-modal/react'
import { FinalModal } from '@final-modal/react'

export function Sheet(props: FinalModalProps) {
  return <FinalModal contentTransition="vfm-slide-down" swipeToClose="down" {...props} />
}
```
