import type { Vfm } from '../types'
import { missingVfmError, resolveVfm } from '../plugin'

/**
 * Returns the vfm instance. Equivalent to using `$vfm` inside templates.
 */
export function useVfm(): Vfm {
  const vfm = resolveVfm()
  if (!vfm)
    throw missingVfmError()
  return vfm
}
