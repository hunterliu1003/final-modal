export const poster = 3.6
export const start = { x: 700, y: 690 }

const stage = `
  <style>
    body { display: flex; align-items: center; justify-content: center; gap: 44px; height: 100vh; overflow: clip; background: color-mix(in srgb, var(--page) 90%, var(--ink)); }
    iframe { display: block; border: 0; }
    .window { overflow: clip; border-radius: 14px; background: var(--surface); box-shadow: var(--shadow); }
    .window__bar { display: flex; align-items: center; gap: 8px; height: 36px; padding-inline: 14px; border-bottom: 1px solid var(--line); }
    .window__bar i { width: 11px; height: 11px; border-radius: 50%; background: var(--line); }
    .phone { padding: 8px; border-radius: 52px; background: #1e1a15; box-shadow: var(--shadow); }
    .phone iframe { border-radius: 44px; }
  </style>
  <div class="window"><div class="window__bar"><i></i><i></i><i></i></div><iframe name="window" width="800" height="680"></iframe></div>
  <div class="phone"><iframe name="phone" width="340" height="700"></iframe></div>`

export async function setUp(page) {
  await page.evaluate((stage) => {
    document.body.innerHTML = stage
    return Promise.all([...document.querySelectorAll('iframe')].map(iframe => new Promise((resolve) => {
      iframe.onload = resolve
      iframe.src = location.href
    })))
  }, stage)
  await Promise.all(page.frames().map(frame => frame.waitForLoadState('networkidle')))
}

export default async function ({ page, wait, move, down, up, click }) {
  const desktop = page.frame('window')
  const phone = page.frame('phone')
  await wait(400)
  await click(desktop.getByRole('button', { name: 'Share' }), 650)
  await wait(800)
  await click(phone.getByRole('button', { name: 'Share' }), 750)
  await wait(1100)

  const heading = await phone.getByRole('heading', { name: 'Share' }).boundingBox()
  const grip = { x: heading.x + 110, y: heading.y + 8 }
  await move(grip, 450)
  await down()
  /** Frame by frame, and let go while it is still moving. */
  for (let i = 1; i <= 16; i++)
    await move({ x: grip.x + i / 2, y: grip.y + 1.9 * i ** 1.8 }, 16)
  await up()
  await wait(600)

  await click(desktop.getByRole('button', { name: 'Copy link' }), 750)
  await wait(1000)
  await click(desktop.getByRole('button', { name: 'Close' }), 450)
  await wait(150)
  await move(start, 600)
}
