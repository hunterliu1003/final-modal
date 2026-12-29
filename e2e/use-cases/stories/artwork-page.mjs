export const poster = 2.4

/** The address and the buttons of the browser are half of the story, and a recording has neither. */
const stage = `
  <style>
    body { display: grid; grid-template-rows: auto 1fr; height: 100vh; overflow: clip; }
    iframe { width: 100%; height: 100%; border: 0; }
    .bar { display: grid; grid-template-columns: 1fr 640px 1fr; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--line); background: var(--surface); }
    .bar button:disabled { opacity: .3; }
    .address { padding: 7px 0; border-radius: 999px; background: var(--page); color: var(--muted); font-size: 19px; line-height: 26px; text-align: center; }
    .address span { color: var(--ink); font-weight: 550; }
  </style>
  <div class="bar">
    <div>
      <button class="icon-button" aria-label="Go back"><i class="icon icon--arrow-left"></i></button>
      <button class="icon-button" aria-label="Go forward"><i class="icon icon--arrow-right"></i></button>
    </div>
    <p class="address">atrium.example<span></span></p>
  </div>
  <iframe name="site"></iframe>`

/** Runs in the page: the bar follows the frame. */
function connect() {
  const iframe = document.querySelector('iframe')
  const { history, location, navigation } = iframe.contentWindow
  const [back, forward] = document.querySelectorAll('.bar button')
  back.onclick = () => history.back()
  forward.onclick = () => history.forward()
  const update = () => {
    back.disabled = !navigation.canGoBack
    forward.disabled = !navigation.canGoForward
    document.querySelector('.address span').textContent = location.pathname
  }
  navigation.addEventListener('currententrychange', update)
  update()
}

/** Runs in the page and in the frame. The recorder gives each a pointer: only the one shows where the mouse is. */
function sharePointer() {
  const pointer = document.querySelector(':root > [popover]')
  pointer.style.display = 'revert'
  for (const type of ['pointerenter', 'pointermove'])
    document.querySelector('iframe')?.addEventListener(type, () => pointer.hidePopover())
}

export default async function ({ page, wait, move, click }) {
  await page.evaluate((stage) => {
    document.body.innerHTML = stage
    return new Promise((resolve) => {
      const iframe = document.querySelector('iframe')
      iframe.onload = resolve
      iframe.src = location.pathname
    })
  }, stage)
  await page.waitForLoadState('networkidle')
  const site = page.frame('site')
  /** Nuxt hydrates in steps, and each waits for a timer or a frame of the clock that the recorder has stopped. */
  async function settle() {
    for (let i = 0; i < 20; i++)
      await page.clock.runFor(50)
  }
  await settle()

  /** Opened and closed once before, so that Forward looks the same at the start as at the end. */
  await site.getByRole('link', { name: 'Under the Wave' }).click()
  await settle()
  await site.evaluate(() => history.back())
  await settle()
  await site.evaluate(() => scrollTo(0, 262))
  await page.evaluate(connect)
  await page.evaluate(sharePointer)
  await site.evaluate(sharePointer)

  const start = { x: 1010, y: 470 }
  await page.mouse.move(start.x, start.y)
  /** The picture is still lifted from that click, and would come down in the first frames. */
  await site.evaluate(() => document.getAnimations().forEach(animation => animation.finish()))
  await move(start, 20)
  await wait(350)
  await click(site.getByRole('link', { name: 'Under the Wave' }), 700)
  await wait(1300)
  await click(site.getByRole('link', { name: 'Next' }), 700)
  await wait(1000)
  await click(page.getByRole('button', { name: 'Go back' }), 750)
  await wait(850)
  await click(page.getByRole('button', { name: 'Go forward' }), 350)
  await wait(850)
  /** Outside of the modal. */
  await click({ x: 1244, y: 520 }, 700)
  await wait(150)
  await move(start, 500)
}
