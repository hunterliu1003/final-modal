import type { ActivatedRouteSnapshot, Routes } from '@angular/router'
import { artwork } from './art'
import { order } from './artwork-page/demo'
import { Collection } from './collection'
import { NotFound } from './not-found'

export const routes: Routes = [
  {
    path: '',
    /** Stays while the modal opens and closes over it, and shows the pages below it. */
    component: Collection,
    children: [
      {
        path: '',
        pathMatch: 'full',
        children: [],
        title: 'The collection',
        data: { description: 'Paintings, prints, a tapestry and one small blue hippopotamus.' },
      },
      {
        path: 'works/:slug',
        /** Any other address is a 404. */
        canMatch: [(_route, [, slug]) => order.includes(slug.path)],
        children: [],
        title: ({ params: { slug } }) => {
          const { title, artist } = artwork(slug)
          return `${title}, ${artist}`
        },
        resolve: { work: ({ params: { slug } }: ActivatedRouteSnapshot) => artwork(slug) },
      },
    ],
  },
  { path: '**', component: NotFound, title: 'Nothing hangs here' },
]
