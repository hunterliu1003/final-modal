import type { ReactNode } from 'react'
import { page } from '../../shared/texts'

export function PageBehind({ onOpen, children }: { onOpen: () => void, children?: ReactNode }) {
  return (
    <main className="page">
      <h1 className="page__title">{page.title}</h1>
      <p className="muted">{page.text}</p>
      <div className="page__bar">
        <button type="button" className="button button--primary" onClick={onOpen}>Open</button>
        <p role="status">{children}</p>
      </div>
      {page.rows.map(row => (
        <label key={row} className="page__row">
          <input type="checkbox" />
          {row}
        </label>
      ))}
    </main>
  )
}
