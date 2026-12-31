import type { CSSProperties } from 'react'
import { useState } from 'react'
import { thumbnail, works } from './demo'
import { ImageViewer } from './ImageViewer'
import './demo.css'

export default function Demo() {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)

  function show(next: number) {
    setIndex(next)
    setOpen(true)
  }

  return (
    <>
      <main className="room">
        <header className="room__text">
          <p className="room__museum">Atrium</p>
          <h1>Weather</h1>
          <p className="room__intro">
            Wind over Suruga, rain on Shin-Ōhashi Bridge, the heat of a harvest, and a few rooms to wait it out.
          </p>
        </header>
        <ul className="room__wall">
          {works.map((work, i) => (
            <li key={work.slug} style={{ '--ratio': work.width / work.height } as CSSProperties}>
              <button id={work.slug} type="button" onClick={() => show(i)}>
                <img src={work.small} alt={work.title} width={work.width} height={work.height} style={{ background: work.color }} draggable={false} />
              </button>
            </li>
          ))}
        </ul>
      </main>

      <ImageViewer open={open} onOpenChange={setOpen} images={works} index={index} onIndexChange={setIndex} thumbnail={thumbnail}>
        {work => (
          <>
            <h2 className="work-title label__title">{work.title}</h2>
            <p className="label__artist">
              <b>{work.artist}</b>
              {', '}
              <span>{work.date}</span>
            </p>
            <p className="label__about">
              {work.medium}
              <br />
              {work.size}
            </p>
            <p className="label__note">{work.note}</p>
          </>
        )}
      </ImageViewer>
    </>
  )
}
