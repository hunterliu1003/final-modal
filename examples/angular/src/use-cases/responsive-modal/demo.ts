import { Component, computed, signal, ViewEncapsulation } from '@angular/core'
import { artImage } from '../../art'
import { about, facts, firstLists, link, work } from './data'
import { ResponsiveModal } from './responsive-modal'
import { SaveWork } from './save-work'
import { ShareWork } from './share-work'
import { WorkStory } from './work-story'

const shared = { title: work.title, url: link }

@Component({
  selector: 'app-demo',
  imports: [ResponsiveModal, SaveWork, ShareWork, WorkStory],
  template: `
    <div class="artwork">
      <header class="artwork__bar">
        <span class="artwork__name">Atrium</span>
      </header>
      <main>
        <img
          class="artwork__image"
          [src]="image"
          alt="A white unicorn lies in a round fence, chained to a tree, in a field of flowers"
          [style.background]="work.color"
        >
        <div class="artwork__text">
          <h1 class="work-title">{{ work.title }}</h1>
          <p class="artwork__artist">{{ work.artist }}, {{ work.date }}</p>
          <div class="artwork__actions">
            <button type="button" class="button" (click)="sharing.set(true)">
              <i class="icon icon--share-2"></i>Share
            </button>
            <button type="button" class="button" (click)="saving.set(true)">
              <i class="icon" [class]="saved() ? 'icon--bookmark-check' : 'icon--bookmark'"></i>{{ saved() ? 'Saved' : 'Save' }}
            </button>
            <button type="button" class="button" (click)="reading.set(true)">
              <i class="icon icon--book-open"></i>The story
            </button>
          </div>
          @for (paragraph of about; track paragraph) {
            <p>{{ paragraph }}</p>
          }
          <dl class="artwork__facts">
            @for (fact of facts; track fact[0]) {
              <div>
                <dt>{{ fact[0] }}</dt>
                <dd>{{ fact[1] }}</dd>
              </div>
            }
          </dl>
        </div>
      </main>
    </div>

    <app-responsive-modal [(open)]="sharing" title="Share">
      <ng-template #content><app-share-work /></ng-template>
      @if (canShare) {
        <ng-template #footer>
          <button type="button" class="button" (click)="share()">
            <i class="icon icon--share-2"></i>More ways to share
          </button>
        </ng-template>
      }
    </app-responsive-modal>

    <app-responsive-modal [(open)]="saving" title="Save to a list" description="Find it again on your visit.">
      <ng-template #content><app-save-work [(lists)]="lists" [work]="work.slug" /></ng-template>
      <ng-template #footer>
        <button type="button" class="button button--primary" (click)="saving.set(false)">Done</button>
      </ng-template>
    </app-responsive-modal>

    <app-responsive-modal [(open)]="reading" title="The hunt for the unicorn" description="Seven tapestries, woven around 1500">
      <ng-template #content><app-work-story /></ng-template>
    </app-responsive-modal>
  `,
  styleUrl: './demo.css',
  encapsulation: ViewEncapsulation.None,
})
export class Demo {
  protected readonly image = artImage(work.slug, 1400)
  protected readonly work = work
  protected readonly about = about
  protected readonly facts = Object.entries(facts)
  protected readonly canShare = navigator.canShare?.(shared)

  protected readonly sharing = signal(false)
  protected readonly saving = signal(false)
  protected readonly reading = signal(false)

  protected readonly lists = signal(firstLists())
  protected readonly saved = computed(() => this.lists().some(({ works }) => works.includes(work.slug)))

  protected share() {
    /** Closing the sheet of the system without sharing rejects. */
    navigator.share(shared).catch(() => {})
  }
}
