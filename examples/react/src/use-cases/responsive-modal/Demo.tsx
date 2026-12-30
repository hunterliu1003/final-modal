import { useState } from 'react'
import { artImage } from '../../art'
import { about, facts, firstLists, link, work } from './demo'
import { ResponsiveModal } from './ResponsiveModal'
import { SaveWork } from './SaveWork'
import { ShareWork } from './ShareWork'
import { WorkStory } from './WorkStory'
import './demo.css'

const shared = { title: work.title, url: link }

export default function Demo() {
  const [sharing, setSharing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reading, setReading] = useState(false)

  const [lists, setLists] = useState(firstLists)
  const saved = lists.some(({ works }) => works.includes(work.slug))

  function share() {
    /** Closing the sheet of the system without sharing rejects. */
    navigator.share(shared).catch(() => {})
  }

  return (
    <>
      <div className="artwork">
        <header className="artwork__bar">
          <span className="artwork__name">Atrium</span>
        </header>
        <main>
          <img
            className="artwork__image"
            src={artImage(work.slug, 1400)}
            alt="A white unicorn lies in a round fence, chained to a tree, in a field of flowers"
            style={{ background: work.color }}
          />
          <div className="artwork__text">
            <h1 className="work-title">{work.title}</h1>
            <p className="artwork__artist">{`${work.artist}, ${work.date}`}</p>
            <div className="artwork__actions">
              <button type="button" className="button" onClick={() => setSharing(true)}>
                <i className="icon icon--share-2" />
                Share
              </button>
              <button type="button" className="button" onClick={() => setSaving(true)}>
                <i className={`icon ${saved ? 'icon--bookmark-check' : 'icon--bookmark'}`} />
                {saved ? 'Saved' : 'Save'}
              </button>
              <button type="button" className="button" onClick={() => setReading(true)}>
                <i className="icon icon--book-open" />
                The story
              </button>
            </div>
            {about.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
            <dl className="artwork__facts">
              {Object.entries(facts).map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </main>
      </div>

      <ResponsiveModal
        open={sharing}
        onOpenChange={setSharing}
        title="Share"
        footer={navigator.canShare?.(shared) && (
          <button type="button" className="button" onClick={share}>
            <i className="icon icon--share-2" />
            More ways to share
          </button>
        )}
      >
        <ShareWork />
      </ResponsiveModal>

      <ResponsiveModal
        open={saving}
        onOpenChange={setSaving}
        title="Save to a list"
        description="Find it again on your visit."
        footer={<button type="button" className="button button--primary" onClick={() => setSaving(false)}>Done</button>}
      >
        <SaveWork work={work.slug} lists={lists} onListsChange={setLists} />
      </ResponsiveModal>

      <ResponsiveModal open={reading} onOpenChange={setReading} title="The hunt for the unicorn" description="Seven tapestries, woven around 1500">
        <WorkStory />
      </ResponsiveModal>
    </>
  )
}
