import type { CSSProperties } from 'react'
import type { Artwork } from '../art'
import { FinalModal } from '@final-modal/react'
import { artImage } from '../art'
import './work-modal.css'

interface Props {
  work: Artwork
  isInVisit: boolean
  onToggle: () => void
}

export default function WorkModal({ work, isInVisit, onToggle }: Props) {
  return (
    <FinalModal
      className="work-modal"
      contentClassName="work"
      contentTransition="work"
      overlayClassName="scrim"
      overlayTransition="vfm-fade"
      aria-labelledby="work-title"
    >
      {({ close }) => (
        <div className="work__layout">
          <div className="work__wall" style={{ '--color': work.color } as CSSProperties}>
            <img src={artImage(work.slug, 1400)} width={work.width} height={work.height} alt="" />
          </div>
          <div className="work__label">
            <span className="tag">React</span>
            <h2 id="work-title" className="work-title">{work.title}</h2>
            <p>
              {`${work.artist}, ${work.date}`}
              <br />
              <span className="muted">{work.medium}</span>
            </p>
            <p>{work.note}</p>
            <p className="work__room">
              <span className="icon icon--map-pin" />
              {work.room}
            </p>
            <div className="work__actions">
              <button
                type="button"
                className={isInVisit ? 'button' : 'button button--primary'}
                onClick={() => {
                  onToggle()
                  close()
                }}
              >
                {isInVisit ? 'Remove from my visit' : 'Add to my visit'}
              </button>
              <button type="button" className="button" onClick={close}>Close</button>
            </div>
          </div>
        </div>
      )}
    </FinalModal>
  )
}
