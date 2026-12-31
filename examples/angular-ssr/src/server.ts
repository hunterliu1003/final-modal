import path from 'node:path'
import process from 'node:process'
import { AngularNodeAppEngine, createNodeRequestHandler, isMainModule, writeResponseToNodeResponse } from '@angular/ssr/node'
import express from 'express'

const app = express()
const angular = new AngularNodeAppEngine()

app.use(express.static(path.join(import.meta.dirname, '../browser'), { maxAge: '1y', index: false, redirect: false }))

app.use((request, response, next) => {
  angular.handle(request)
    .then(page => page ? writeResponseToNodeResponse(page, response) : next())
    .catch(next)
})

if (isMainModule(import.meta.url)) {
  const { PORT = 4000 } = process.env
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`))
}

/** For `ng serve` and `ng build`. */
export const reqHandler = createNodeRequestHandler(app)
