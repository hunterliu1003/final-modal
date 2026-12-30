import type { Metadata } from 'next'
import Link from 'next/link'
import '@/artwork-page/demo.css'

export const metadata: Metadata = { title: 'Nothing hangs here' }

export default function NotFound() {
  return (
    <div className="collection">
      <header className="collection__name">Atrium</header>
      <main className="nothing">
        <div className="nothing__place" />
        <div>
          <h1>Nothing hangs here</h1>
          <p>There is no work at this address. Maybe a piece of the link got lost, or the work is on loan.</p>
          <Link href="/" className="button">
            <i className="icon icon--arrow-left" />
            Back to the collection
          </Link>
        </div>
      </main>
    </div>
  )
}
