import type { RouteDefinition } from '@solidjs/router'
import { Title } from '@solidjs/meta'
import { httpStatus } from '@solidjs/web'
import '../artwork-page/demo.css'

export const route = { preload: () => httpStatus(404) } satisfies RouteDefinition

export default function NotFound() {
  return (
    <div class="collection">
      <Title>Nothing hangs here · Atrium</Title>
      <header class="collection__name">Atrium</header>
      <main class="nothing">
        <div class="nothing__place" />
        <div>
          <h1>Nothing hangs here</h1>
          <p>There is no work at this address. Maybe a piece of the link got lost, or the work is on loan.</p>
          <a href={import.meta.env.BASE_URL} class="button">
            <i class="icon icon--arrow-left" />
            Back to the collection
          </a>
        </div>
      </main>
    </div>
  )
}
