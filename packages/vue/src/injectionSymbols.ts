import type { InjectionKey } from 'vue'
import type { Vfm } from './types'

/** Registered, so every copy of this package on the page, such as one that `vue-final-modal` brings along, finds the same vfm. */
export const vfmSymbol = Symbol.for('final-modal.vfm.v1') as InjectionKey<Vfm>
