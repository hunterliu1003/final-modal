import { createSignal, createStore, For } from 'solid-js'
import { artImage } from '../../art'
import { about, facts, firstLists, link, work } from './demo'
import { ResponsiveModal } from './ResponsiveModal'
import { SaveWork } from './SaveWork'
import { ShareWork } from './ShareWork'
import { WorkStory } from './WorkStory'
import './demo.css'

export default function Demo() {
  const [sharing, setSharing] = createSignal(false)
  const [saving, setSaving] = createSignal(false)
  const [reading, setReading] = createSignal(false)

  const [lists, setLists] = createStore(firstLists())
  const saved = () => lists.some(({ works }) => works.includes(work.slug))

  function save(id: number, checked: boolean) {
    setLists((draft) => {
      const { works } = draft.find(list => list.id === id)!
      if (checked)
        works.push(work.slug)
      else
        works.splice(works.indexOf(work.slug), 1)
    })
  }

  function addList(name: string) {
    setLists((draft) => {
      draft.push({ id: draft.length, name, works: [work.slug] })
    })
  }

  const shared = { title: work.title, url: link }
  const canShare = navigator.canShare?.(shared)

  function share() {
    /** Closing the sheet of the system without sharing rejects. */
    navigator.share(shared).catch(() => {})
  }

  return (
    <>
      <div class="artwork">
        <header class="artwork__bar">
          <span class="artwork__name">Atrium</span>
        </header>
        <main>
          <img
            class="artwork__image"
            src={artImage(work.slug, 1400)}
            alt="A white unicorn lies in a round fence, chained to a tree, in a field of flowers"
            style={{ background: work.color }}
          />
          <div class="artwork__text">
            <h1 class="work-title">{work.title}</h1>
            <p class="artwork__artist">{`${work.artist}, ${work.date}`}</p>
            <div class="artwork__actions">
              <button type="button" class="button" onClick={() => setSharing(true)}>
                <i class="icon icon--share-2" />
                Share
              </button>
              <button type="button" class="button" onClick={() => setSaving(true)}>
                <i class={['icon', saved() ? 'icon--bookmark-check' : 'icon--bookmark']} />
                {saved() ? 'Saved' : 'Save'}
              </button>
              <button type="button" class="button" onClick={() => setReading(true)}>
                <i class="icon icon--book-open" />
                The story
              </button>
            </div>
            <For each={about}>
              {paragraph => <p>{paragraph}</p>}
            </For>
            <dl class="artwork__facts">
              <For each={Object.entries(facts)}>
                {([name, value]) => (
                  <div>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                )}
              </For>
            </dl>
          </div>
        </main>
      </div>

      <ResponsiveModal
        open={sharing()}
        onOpenChange={setSharing}
        title="Share"
        footer={canShare && (
          <button type="button" class="button" onClick={share}>
            <i class="icon icon--share-2" />
            More ways to share
          </button>
        )}
      >
        <ShareWork />
      </ResponsiveModal>

      <ResponsiveModal
        open={saving()}
        onOpenChange={setSaving}
        title="Save to a list"
        description="Find it again on your visit."
        footer={<button type="button" class="button button--primary" onClick={() => setSaving(false)}>Done</button>}
      >
        <SaveWork work={work.slug} lists={lists} onSave={save} onAdd={addList} />
      </ResponsiveModal>

      <ResponsiveModal open={reading()} onOpenChange={setReading} title="The hunt for the unicorn" description="Seven tapestries, woven around 1500">
        <WorkStory />
      </ResponsiveModal>
    </>
  )
}
