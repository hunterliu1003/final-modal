import type { Artwork } from '#lib/art.ts'

declare global {
  namespace App {
    interface PageData {
      work?: Artwork
    }
  }
}
