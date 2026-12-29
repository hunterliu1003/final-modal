import type { Site } from './sites'
import process from 'node:process'
import { SITES } from './sites'

/** The site to run or to build: `FM_SITE=react pnpm dev`. */
export const site = (process.env.FM_SITE ?? 'vue') as Site
if (!(site in SITES))
  throw new Error(`FM_SITE is ${site}, and has to be one of ${Object.keys(SITES).join(', ')}`)
