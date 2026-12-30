import type { ComponentType } from 'react'
import { ModalsContainer } from '@final-modal/react'
import { lazy, Suspense } from 'react'
import { basics } from './basics'
import { examples } from './examples'

const demos = import.meta.glob<{ default: ComponentType }>(['./use-cases/*/Demo.tsx', './basics/*/Demo.tsx'])
const slug = new URLSearchParams(location.search).get('example')
const load = Object.entries(demos).find(([path]) => path.endsWith(`/${slug}/Demo.tsx`))?.[1]
const Demo = load && lazy(load)

export function App() {
  return (
    <>
      {Demo ? <Suspense><Demo /></Suspense> : <Index />}
      <ModalsContainer />
    </>
  )
}

function Index() {
  return (
    <main className="index">
      <h1>Final Modal for React</h1>
      <ul>
        {[...examples, ...basics].map(({ slug, title, description }) => (
          <li key={slug}>
            <a href={`?example=${slug}`}>
              <strong>{title}</strong>
              <span className="muted">{description}</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}
