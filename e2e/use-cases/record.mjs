/**
 * Records the clip of a use case, in both themes: `node use-cases/record.mjs <use case> <folder for the clips>`.
 * It moves the time of the page itself, one frame after another. So a clip is smooth on a busy machine too, and the clips of two apps can be compared frame by frame.
 */
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { chromium, devices } from '@playwright/test'

const [slug, folder] = process.argv.slice(2)
const baseURL = process.env.BASE_URL ?? 'http://localhost:4330/vue'
/**
 * A story says when in its clip, in seconds, the `poster` is: the frame that stands for it while it does not play.
 * It can also say where the pointer starts, and set the scene in the page before.
 */
const { default: play, phone, poster, setUp, start } = await import(`./stories/${slug}.mjs`)
const FRAME = 1000 / 60
const size = phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }

/** Runs in the page, and in each frame of it: the pointer that a recording does not have, and the animations that follow the time of the clip. */
function prepare() {
  /** The one of the browser itself: the clock of the clip replaces it later. */
  const { requestAnimationFrame } = window
  const seen = new WeakSet()

  /** Waits for what takes time of the machine: new pictures, and the reports of a ResizeObserver, which come with a frame of the browser. */
  async function settle() {
    const images = Array.from(document.images).filter(image => !seen.has(image) && image.loading !== 'lazy')
    await Promise.all(images.map(async (image) => {
      seen.add(image)
      await image.decode()
      /** A page that shows a picture once it is decoded asks for that on `load`, so after the first time here. */
      await image.decode()
    }))
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  }

  window.stepAnimations = async (ms) => {
    await settle()
    for (const animation of document.getAnimations()) {
      const next = animation.currentTime + ms
      if (next >= animation.effect.getComputedTiming().endTime)
        animation.finish()
      else
        animation.currentTime = next
    }
    await settle()
  }

  addEventListener('DOMContentLoaded', () => {
    /** On a screen as narrow as this, it is a finger. */
    const phone = innerWidth < 500
    const pointer = document.createElement('div')
    pointer.setAttribute('popover', 'manual')
    pointer.style.cssText = `all: initial; display: revert; position: fixed; inset: 0 auto auto 0; width: 28px; height: 28px; pointer-events: none; translate: -99px; ${phone
      ? 'border-radius: 50%; margin: -14px; background: rgb(128 128 128 / .35); box-shadow: 0 0 0 1.5px rgb(255 255 255 / .8), 0 1px 6px rgb(0 0 0 / .4); opacity: 0;'
      : `background: url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><path d="M5 3l16.5 10.2-7.3 1.5-4 6.6z" fill="#111" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>')}") 0 0 / contain;`}`
    document.documentElement.append(pointer)
    const follow = (event) => {
      pointer.hidePopover()
      /** That has one of its own. */
      if (event.target instanceof HTMLIFrameElement)
        return
      /** Shown again, it is on top of whatever the page has put into the top layer since. */
      pointer.showPopover()
      pointer.style.translate = `${event.clientX - (phone ? 0 : 5)}px ${event.clientY - (phone ? 0 : 3)}px`
      pointer.style.scale = event.buttons ? '.86' : '1'
      if (phone)
        pointer.style.opacity = event.buttons ? '1' : '0'
    }
    for (const type of ['pointerover', 'pointermove', 'pointerdown', 'pointerup'])
      addEventListener(type, follow, true)
    document.documentElement.addEventListener('pointerleave', () => pointer.hidePopover())
  })
}

async function record(browser, theme) {
  const context = await browser.newContext({
    ...(phone && devices['iPhone 15']),
    hasTouch: false,
    viewport: size,
    deviceScaleFactor: phone ? 2 : 1,
    colorScheme: theme,
  })
  const page = await context.newPage()
  await page.addInitScript(prepare)
  await page.clock.install({ time: new Date('2026-06-12T10:30:00') })
  await page.goto(`${baseURL}/?example=${slug}`, { waitUntil: 'networkidle' })
  await setUp?.(page)
  const at = { x: size.width * 0.62, y: size.height * 0.72, ...start }
  await page.mouse.move(at.x, at.y)
  /** A document that comes later would count its animation frames from another moment in each recording. */
  await page.clock.pauseAt(new Date('2026-06-12T10:31:00'))
  /** Stops the time of all animations: only `stepAnimations` moves them now, however long the machine takes. */
  const devtools = await context.newCDPSession(page)
  await devtools.send('Animation.enable')
  await devtools.send('Animation.setPlaybackRate', { playbackRate: 0 })
  /** A story may put frames into the page, to show two sizes at once. */
  const stepAnimations = ms => Promise.all(page.frames().map(frame => frame.evaluate(ms => window.stepAnimations(ms), ms)))
  await stepAnimations(10_000)

  const file = path.join(folder, `${slug}-${theme}`)
  const encoder = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${file}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })

  let time = 0
  async function frame() {
    await page.clock.runFor(FRAME)
    await stepAnimations(FRAME)
    if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 95 })))
      await once(encoder.stdin, 'drain')
    time += FRAME
  }

  const stage = {
    page,
    async wait(ms) {
      for (let passed = 0; passed < ms; passed += FRAME)
        await frame()
    },
    /** Moves the pointer to a point, or to the middle of an element, the way a hand does. */
    async move(target, ms = 600) {
      const box = 'x' in target ? { width: 0, height: 0, ...target } : await target.boundingBox()
      const from = { ...at }
      const to = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      const frames = Math.round(ms / FRAME)
      for (let i = 1; i <= frames; i++) {
        const t = i / frames
        const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
        at.x = from.x + (to.x - from.x) * eased
        at.y = from.y + (to.y - from.y) * eased
        await page.mouse.move(at.x, at.y)
        await frame()
      }
    },
    async down() {
      await page.mouse.down()
      await stage.wait(80)
    },
    async up() {
      await page.mouse.up()
      await frame()
    },
    async click(target, ms) {
      await stage.move(target, ms)
      await stage.down()
      await stage.up()
    },
    async press(key) {
      await page.keyboard.press(key)
      await stage.wait(60)
    },
    async type(text) {
      for (const letter of text) {
        await page.keyboard.type(letter)
        await stage.wait(95)
      }
    },
  }

  await play(stage)
  await stage.wait(300)
  encoder.stdin.end()
  await once(encoder, 'close')
  await context.close()
  const picture = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(poster), '-i', `${file}.mp4`, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-'], { maxBuffer: 1e8 })
  execFileSync('cwebp', ['-quiet', '-q', '84', '-o', `${file}.webp`, '--', '-'], { input: picture })
  process.stdout.write(`${file}.mp4 ${(time / 1000).toFixed(1)}s\n`)
}

mkdirSync(folder, { recursive: true })
const browser = await chromium.launch()
await Promise.all(['light', 'dark'].map(theme => record(browser, theme)))
await browser.close()
