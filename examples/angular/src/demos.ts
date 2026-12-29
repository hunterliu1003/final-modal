import type { Type } from '@angular/core'

/** The entry of each example, by its name in the address. */
export const demos: Record<string, (() => Promise<{ Demo: Type<unknown> }>) | undefined> = {
}
