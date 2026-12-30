import type { MetaDefinition } from '@angular/platform-browser'
import type { RouterStateSnapshot } from '@angular/router'
import type { Artwork } from './art'
import { Location } from '@angular/common'
import { DOCUMENT, inject, Injectable } from '@angular/core'
import { Meta, Title } from '@angular/platform-browser'
import { TitleStrategy } from '@angular/router'
import { artImage } from './art'

/** Canonical links and Open Graph images have to be absolute. Set it to where your site is. */
const siteUrl = 'https://atrium.example'

/** What a page says about itself to browsers, search engines and apps that show a link to it. The router asks for it after each navigation. */
@Injectable()
export class Head extends TitleStrategy {
  private readonly title = inject(Title)
  private readonly meta = inject(Meta)
  private readonly location = inject(Location)
  private readonly document = inject(DOCUMENT)
  /** Those that not every page has. */
  private tags: HTMLMetaElement[] = []

  override updateTitle(snapshot: RouterStateSnapshot) {
    const absolute = (path: string) => siteUrl + this.location.prepareExternalUrl(path)
    /** Without the query, which campaigns add. */
    const address = absolute(snapshot.url.replace(/[?#].*/, '')).replace(/\/$/, '')

    let page = snapshot.root
    while (page.firstChild)
      page = page.firstChild
    const { description, work } = page.data as { description?: string, work?: Artwork }

    const tags: MetaDefinition[] = description ? [{ name: 'description', content: description }] : []
    if (work) {
      tags.push(
        { name: 'description', content: work.note },
        { property: 'og:title', content: work.title },
        { property: 'og:image', content: absolute(`/${artImage(work.slug, 1400)}`) },
        { property: 'og:image:width', content: `${work.width}` },
        { property: 'og:image:height', content: `${work.height}` },
        { property: 'og:image:alt', content: work.title },
      )
    }

    this.title.setTitle(`${this.buildTitle(snapshot)} · Atrium`)
    this.document.querySelector('link[rel=canonical]')!.setAttribute('href', address)
    this.meta.updateTag({ property: 'og:url', content: address })
    this.tags.forEach(tag => tag.remove())
    this.tags = this.meta.addTags(tags)
  }
}
