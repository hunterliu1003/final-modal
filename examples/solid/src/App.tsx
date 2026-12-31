import type { Component } from 'solid-js'
import { ModalsContainer } from '@final-modal/solid'
import { For, lazy, Loading } from 'solid-js'
import { basics } from './basics'
import { examples } from './examples'

const demos = import.meta.glob<{ default: Component }>(['./use-cases/*/Demo.tsx', './basics/*/Demo.tsx'])
const slug = new URLSearchParams(location.search).get('example')
const load = Object.entries(demos).find(([path]) => path.endsWith(`/${slug}/Demo.tsx`))?.[1]
const Demo = load && lazy(load)

export function App() {
  return (
    <>
      {Demo ? <Loading><Demo /></Loading> : <Index />}
      <ModalsContainer />
    </>
  )
}

function Index() {
  return (
    <main class="index">
      <h1>Final Modal for Solid</h1>
      <ul>
        <For each={[...examples, ...basics]}>
          {example => (
            <li>
              <a href={`?example=${example.slug}`}>
                <strong>{example.title}</strong>
                <span class="muted">{example.description}</span>
              </a>
            </li>
          )}
        </For>
      </ul>
    </main>
  )
}
