import { createSignal, For } from 'solid-js'
import { thumbnail, works } from './demo'
import { ImageViewer } from './ImageViewer'
import './demo.css'

export default function Demo() {
  const [open, setOpen] = createSignal(false)
  const [index, setIndex] = createSignal(0)

  function show(next: number) {
    setIndex(next)
    setOpen(true)
  }

  return (
    <>
      <main class="room">
        <header class="room__text">
          <p class="room__museum">Atrium</p>
          <h1>Weather</h1>
          <p class="room__intro">
            Wind over Suruga, rain on Shin-Ōhashi Bridge, the heat of a harvest, and a few rooms to wait it out.
          </p>
        </header>
        <ul class="room__wall">
          <For each={works}>
            {(work, i) => (
              <li style={{ '--ratio': work.width / work.height }}>
                <button id={work.slug} type="button" onClick={() => show(i())}>
                  <img src={work.small} alt={work.title} width={work.width} height={work.height} style={{ background: work.color }} draggable="false" />
                </button>
              </li>
            )}
          </For>
        </ul>
      </main>

      <ImageViewer open={open()} onOpenChange={setOpen} images={works} index={index()} onIndexChange={setIndex} thumbnail={thumbnail}>
        {work => (
          <>
            <h2 class="work-title label__title">{work.title}</h2>
            <p class="label__artist">
              <b>{work.artist}</b>
              {', '}
              <span>{work.date}</span>
            </p>
            <p class="label__about">
              {work.medium}
              <br />
              {work.size}
            </p>
            <p class="label__note">{work.note}</p>
          </>
        )}
      </ImageViewer>
    </>
  )
}
