```ts [src/sheet.ts]
import type { CreateModalOptions, CreateModalReturn } from '@final-modal/web'
import { createModal } from '@final-modal/web'

export function createSheet(options: CreateModalOptions): CreateModalReturn {
  return createModal({ contentTransition: 'vfm-slide-down', swipeToClose: 'down', ...options })
}
```
